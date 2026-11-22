"""Kiểm thử đường prepare -> train -> calibrate -> evaluate bằng dữ liệu tổng hợp.

Không dùng kết quả này làm số liệu chất lượng model thật.
"""
import json
from pathlib import Path
import tempfile
import unittest
import cv2
import numpy as np
import ultralytics
from vision.train.fall_lstm.scripts.automatic import automatic_config
from vision.train.fall_lstm.training.prepare import prepare
from vision.train.fall_lstm.training.training import train
from vision.train.fall_lstm.inference.evaluation import evaluate
from vision.train.fall_lstm.training.calibration import calibrate
from vision.train.fall_lstm.core.data import cache_path
from vision.train.fall_lstm.core.data import file_sha256


class PipelineTests(unittest.TestCase):
    def test_complete_pipeline_and_checkpoint(self):
        base=Path('.camera-runtime').resolve()
        base.mkdir(exist_ok=True)
        with tempfile.TemporaryDirectory(prefix='pipeline-test-',dir=base) as name:
            root=Path(name).resolve()
            self.assertTrue(root.is_relative_to(base))
            cfg=automatic_config()
            cfg['automatic_root']=str(root)
            for key, value in {'dataset_root':'fall_dataset','cache_dir':'pose_cache','windows_dir':'.',
                              'manifest':'manifest.json','splits':'splits.json','model_dir':'model',
                              'report_dir':'reports','demo_dir':'demos'}.items():
                cfg['paths'][key]=str(root/value)
            cfg['training'].update(epochs=2,patience=1,batch_size=4,device='cpu')
            weights_hash=file_sha256(Path(cfg['pose']['weights']))
            settings={'pose':cfg['pose'],'fps':5,'weights_sha256':weights_hash,
                      'ultralytics':ultralytics.__version__,'opencv':cv2.__version__,'cache_version':1}
            for label,folder,prefix in ((0,'No_Fall','NORMAL'),(1,'Fall','FALL')):
                for number in range(8):
                    relative=f'{folder}/Raw_Video/{prefix}_{number:04}.mp4'
                    video=root/'fall_dataset'/relative
                    video.parent.mkdir(parents=True,exist_ok=True)
                    writer=cv2.VideoWriter(str(video),cv2.VideoWriter_fourcc(*'mp4v'),5,(16,16))
                    for _ in range(25):writer.write(np.zeros((16,16,3),np.uint8))
                    writer.release()
                    poses=np.zeros((25,17,3),np.float32)
                    poses[:,:,0]=np.linspace(100,200,17)
                    poses[:,:,1]=np.linspace(100,400,17)
                    poses[:,:,2]=.9
                    if label:poses[8:,:,1]+=150
                    boxes=np.tile(np.array([50,50,250,500],np.float32),(25,1))
                    metadata={**settings,'video_id':relative,'size':video.stat().st_size,'mtime_ns':video.stat().st_mtime_ns}
                    cache=cache_path(root/'pose_cache',relative)
                    cache.parent.mkdir(exist_ok=True)
                    np.savez_compressed(cache,sampled_times=np.arange(25)/5,times=np.arange(25)/5,
                        track_ids=np.ones(25,dtype=int),keypoints=poses,boxes=boxes,
                        metadata=np.asarray(json.dumps(metadata)))
            # Mỗi file cần fingerprint riêng để việc loại video trùng không gộp hết fixture.
            # Giữ video hợp lệ; nối metadata thử nghiệm sau phần dữ liệu MP4.
            for number,video in enumerate((root/'fall_dataset').rglob('*.mp4')):
                with video.open('ab') as stream:stream.write(str(number).encode())
                relative=video.relative_to(root/'fall_dataset').as_posix()
                cache=cache_path(root/'pose_cache',relative)
                with np.load(cache,allow_pickle=False) as archive:
                    data={k:archive[k].copy() for k in archive.files}
                meta=json.loads(str(data['metadata'].item()))
                meta.update(size=video.stat().st_size,mtime_ns=video.stat().st_mtime_ns)
                data['metadata']=np.asarray(json.dumps(meta))
                np.savez_compressed(cache,**data)
            self.assertEqual(prepare(cfg)['usable_videos'],16)
            train(cfg)
            calibrated=calibrate(cfg)
            result=evaluate(cfg)
            self.assertEqual(result['threshold'],calibrated['threshold'])
            self.assertIn('alert_metrics',result)
            self.assertTrue((root/'reports/test_alerts.json').is_file())


if __name__=='__main__':unittest.main()
