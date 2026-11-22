import unittest
from types import SimpleNamespace
import numpy as np
from vision.train.fall_lstm.inference.alerts import AlertGate
from vision.train.fall_lstm.core.config import load_config, inference_config
from vision.train.fall_lstm.training.preprocessing import flip_windows, normalize_sequence
from vision.train.fall_lstm.inference.runtime import FrameSampler, TemporalFallMonitor, motion_speed
from vision.train.fall_lstm.core.model import FallPredictor
from vision.train.fall_lstm.training.preprocessing import pose_windows
from vision.train.fall_lstm.core.data import split_videos


def person(identity=1):
    kp = np.zeros((17, 3), dtype=np.float32)
    kp[:, 0] = np.linspace(100, 150, 17)
    kp[:, 1] = np.linspace(100, 400, 17)
    kp[:, 2] = .9
    return SimpleNamespace(track_id=identity, keypoints=kp, bbox=np.array([50, 50, 200, 450], dtype=np.float32))


class GateTests(unittest.TestCase):
    def setUp(self):
        self.config = load_config()
        self.gate = AlertGate(self.config['alert'], .8)

    def test_high_probability_confirms_without_geometry(self):
        results = [self.gate.update(i/5, .9, 1) for i in range(10)]
        self.assertTrue(results[0].confirmed)
        self.assertEqual(sum(r.alert for r in results), 1)
        self.assertEqual(results[0].reason, 'model_confirmed')

    def test_static_normal_person_never_alerts(self):
        self.assertFalse(any(self.gate.update(i/5, .01, 0).alert for i in range(100)))

    def test_suspicion_then_five_seconds_without_motion(self):
        for i in range(3):
            self.gate.update(i/5, .6, 1)
        # Điểm model giảm khi đã nằm yên vẫn giữ bằng chứng nghi ngã trước đó.
        results = [self.gate.update(.6+i/5, .01, 0) for i in range(26)]
        self.assertFalse(any(r.alert for r in results[:-1]))
        self.assertTrue(results[-1].alert)
        self.assertEqual(results[-1].reason, 'model_then_immobile')

    def test_missing_motion_cannot_become_five_seconds(self):
        for i in range(3):self.gate.update(i/5, .6, 0)
        for i in range(3, 25):self.gate.update(i/5, .01, 0)
        self.gate.update(5, .01, None)
        self.assertFalse(self.gate.update(5.4, .01, 0).alert)
        self.assertEqual(self.gate.still_since, 5.4)

    def test_interrupt_discards_suspicion(self):
        for i in range(3):self.gate.update(i/5, .6, 0)
        self.gate.interrupt()
        self.assertFalse(any(self.gate.update(2+i/5, .01, 0).alert for i in range(50)))

    def test_motion_restarts_still_timer(self):
        for i in range(3):self.gate.update(i/5, .6, 0)
        for i in range(3, 20):self.gate.update(i/5, .01, 0)
        self.gate.update(4, .01, 1)
        self.assertFalse(self.gate.update(5.4, .01, 0).alert)

    def test_continuing_model_evidence_renews_suspicion(self):
        for i in range(40):self.gate.update(i/5, .6, 1)
        results=[self.gate.update(8+i/5, .6, 0) for i in range(26)]
        self.assertFalse(any(r.alert for r in results[:-1]))
        self.assertTrue(results[-1].alert)

    def test_invalid_probabilities_never_arm(self):
        for value in (None, float('nan'), float('inf'), -.1, 1.1):
            for i in range(40):self.assertFalse(self.gate.update(i/5, value, 0).alert)

    def test_recovery_and_second_event(self):
        for i in range(10):self.gate.update(i/5, .9, 0)
        for i in range(20):self.gate.update(2+i/5, .01, 1)
        self.assertFalse(self.gate.confirmed)
        results=[self.gate.update(12+i/5, .9, 0) for i in range(10)]
        self.assertEqual(sum(r.alert for r in results), 1)


class DataTests(unittest.TestCase):
    def setUp(self):
        self.config=load_config()
        self.kp=np.stack([person().keypoints for _ in range(self.config["sequence"]["length"])])
        self.boxes=np.stack([person().bbox for _ in range(self.config["sequence"]["length"])])

    def test_normalization_does_not_require_hips(self):
        self.kp[:, [11,12], 2]=0
        self.assertIsNotNone(normalize_sequence(self.kp, self.config['quality'], self.boxes))

    def test_flip_twice_restores_features_without_mutating_cache(self):
        features = normalize_sequence(self.kp, self.config['quality'], self.boxes)[None]
        before = features.copy()
        rng = np.random.default_rng(42)
        np.testing.assert_allclose(features, flip_windows(flip_windows(features, rng, 1), rng, 1))
        np.testing.assert_array_equal(features, before)

    def test_normalization_translation_and_scale(self):
        original=normalize_sequence(self.kp,self.config['quality'],self.boxes)
        changed=self.kp.copy();changed[:,:,:2]=changed[:,:,:2]*2+40
        np.testing.assert_allclose(original,normalize_sequence(changed,self.config['quality'],self.boxes*2+40))

    def test_walking_toward_camera_does_not_change_relative_pose(self):
        original=normalize_sequence(self.kp,self.config['quality'],self.boxes)
        scale=np.linspace(1,2,len(self.kp),dtype=np.float32)
        offset=np.linspace(0,100,len(self.kp),dtype=np.float32)
        changed=self.kp.copy()
        changed[:,:,:2]=changed[:,:,:2]*scale[:,None,None]+offset[:,None,None]
        boxes=self.boxes*scale[:,None]+offset[:,None]
        np.testing.assert_allclose(original,normalize_sequence(changed,self.config['quality'],boxes),atol=1e-6)

    def test_short_clip_is_available_for_training(self):
        count=10
        cache={'sampled_times':np.arange(count)/5,'times':np.arange(count)/5,
               'track_ids':np.ones(count,dtype=int),
               'keypoints':np.stack([person().keypoints for _ in range(count)]),
               'boxes':np.stack([person().bbox for _ in range(count)])}
        windows,_,_,reason=pose_windows(cache,self.config)
        self.assertIsNone(reason)
        self.assertGreater(len(windows),1)

    def test_locked_validation_and_test_groups_stay_out_of_training(self):
        rows=[]
        for group in range(8):
            for label in (0,1):
                rows.append({'video_id':f'{label}/{group}', 'label':label, 'group_id':str(group),
                             'locked_split':'test' if group==0 else 'val' if group==1 else None})
        split=split_videos({'videos':rows},42,[.7,.15,.15])['splits']
        self.assertIn('0/0',split['test'])
        self.assertIn('1/0',split['test'])
        self.assertIn('0/1',split['val'])
        self.assertFalse(set(split['train']) & set(split['test']))

    def test_missing_values_stay_finite_and_invisible(self):
        self.kp[3,0]=np.nan
        x=normalize_sequence(self.kp,self.config['quality'],self.boxes)
        self.assertTrue(np.isfinite(x).all())
        self.assertEqual(x[3,2],0)

    def test_bad_data_is_rejected(self):
        self.kp[:10,:,2]=0
        self.assertIsNone(normalize_sequence(self.kp,self.config['quality'],self.boxes))

    def test_empty_endpoints_are_not_training_evidence(self):
        for endpoint in (0,-1):
            kp=self.kp.copy();kp[endpoint]=0
            self.assertIsNone(normalize_sequence(kp,self.config['quality'],self.boxes))

    def test_training_windows_equal_camera_windows_with_missing_frames(self):
        times=np.arange(10)/5
        indices=np.array([i for i in range(10) if i not in (5,9)])
        poses=np.stack([person().keypoints for _ in indices])
        poses[:,:,0]+=indices[:,None]*10
        boxes=np.stack([person().bbox for _ in indices])
        cache={'sampled_times':times,'times':times[indices],'track_ids':np.ones(len(indices),int),
               'keypoints':poses,'boxes':boxes}
        expected,_,_,_=pose_windows(cache,self.config)
        actual=[]
        def predict(kp,box):
            features=normalize_sequence(kp,self.config['quality'],box)
            if features is not None:actual.append(features)
            return .01 if features is not None else None
        monitor=TemporalFallMonitor(self.config,SimpleNamespace(threshold=.8,predict=predict))
        for i,t in enumerate(times):
            selected=np.flatnonzero(indices==i)
            observations=[] if not len(selected) else [SimpleNamespace(track_id=1,keypoints=poses[selected[0]],bbox=boxes[selected[0]])]
            monitor.update(t,observations)
        np.testing.assert_allclose(np.stack(expected),np.stack(actual))

    def test_motion_units_and_unknown_points(self):
        kp=self.kp[0].copy();kp[:,:2]+=10
        self.assertGreater(motion_speed(self.kp[0],kp,self.boxes[0],.2,.25),0)
        kp[:,2]=0
        self.assertIsNone(motion_speed(self.kp[0],kp,self.boxes[0],.2,.25))

    def test_training_and_live_features_match(self):
        length=len(self.kp)
        cache={'sampled_times':np.arange(length)/5,'times':np.arange(length)/5,
               'track_ids':np.ones(length,dtype=int),'keypoints':self.kp,'boxes':self.boxes}
        windows,_,_,reason=pose_windows(cache,self.config)
        self.assertIsNone(reason)
        np.testing.assert_allclose(windows[0],normalize_sequence(self.kp,self.config['quality'],self.boxes))

    def test_checkpoint_calibration_is_not_overwritten(self):
        trained=load_config();trained['alert']['motion_threshold']=.08
        self.assertEqual(inference_config(trained,load_config())['alert']['motion_threshold'],.08)

    def test_old_checkpoint_requires_retraining(self):
        with self.assertRaisesRegex(ValueError,'Checkpoint'):
            FallPredictor('vision/train/artifacts/automatic/model/best.pt','cpu')


class MonitorTests(unittest.TestCase):
    def setUp(self):
        self.config=load_config()
        self.predictor=SimpleNamespace(threshold=.8,predict=lambda poses,boxes:.9)
        self.monitor=TemporalFallMonitor(self.config,self.predictor)

    def test_camera_fps(self):
        for fps in (5,7,8,10,13):
            sampler=FrameSampler(5);monitor=TemporalFallMonitor(self.config,self.predictor)
            results=[]
            for i in range(fps*6):
                t=i/fps
                if sampler.accept(t):results+=monitor.update(t,[person()])
            self.assertEqual(sum(r.alert for r in results),1, fps)
            self.assertGreater(monitor.statistics['valid_inferences'],0)

    def test_tracking_gap_and_new_id_have_no_inherited_history(self):
        for i in range(20):self.monitor.update(i/5,[person()])
        result=self.monitor.update(5,[person(2)])[0]
        self.assertIsNone(result.confidence)
        self.assertEqual(result.still_seconds,0)

    def test_duplicate_id_and_timestamp_rejected(self):
        with self.assertRaises(ValueError):self.monitor.update(0,[person(),person()])
        self.monitor.reset();self.monitor.update(0,[person()])
        with self.assertRaises(ValueError):self.monitor.update(0,[person()])

    def test_missing_person_has_no_motion_evidence(self):
        for i in range(10):self.monitor.update(i/5,[person()])
        self.monitor.update(2,[])
        self.assertFalse(self.monitor.tracks[1].poses[-1].any())
        self.assertIsNone(self.monitor.tracks[1].gate.still_since)

    def test_small_keypoint_jitter_can_still_confirm_five_seconds(self):
        cfg=load_config();cfg['alert']['motion_threshold']=.02
        predictor=SimpleNamespace(threshold=.8,predict=lambda poses,boxes:.6)
        monitor=TemporalFallMonitor(cfg,predictor)
        rng=np.random.default_rng(42);results=[]
        for i in range(55):
            observation=person()
            observation.keypoints[:,:2]+=rng.normal(0,1.5,(17,2))
            results+=monitor.update(i/5,[observation])
        alerts=[r for r in results if r.alert]
        self.assertEqual(len(alerts),1)
        self.assertEqual(alerts[0].reason,'model_then_immobile')

    def test_continuous_motion_does_not_count_as_immobility(self):
        predictor=SimpleNamespace(threshold=.8,predict=lambda poses,boxes:.6)
        monitor=TemporalFallMonitor(load_config(),predictor)
        results=[]
        for i in range(60):
            observation=person();observation.keypoints[:,0]+=i*10
            results+=monitor.update(i/5,[observation])
        self.assertFalse(any(r.alert for r in results))


if __name__=='__main__':unittest.main()
