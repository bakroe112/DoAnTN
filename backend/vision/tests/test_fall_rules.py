import math
from types import SimpleNamespace
import unittest

import numpy as np

from vision.app.detector.fall_rules import RuleFallMonitor
from vision.app.detector.config import load_config


def pose(hip_y, angle, track_id=1, hidden=(), box=(0, 0, 100, 100)):
    keypoints = np.zeros((17, 3))
    radians = math.radians(angle)
    for shoulder, hip, x in [(5, 11, 45), (6, 12, 55)]:
        keypoints[hip] = (x, hip_y, 1)
        keypoints[shoulder] = (x + 30 * math.sin(radians), hip_y - 30 * math.cos(radians), 1)
    for joint in hidden:
        keypoints[joint, 2] = 0
    return SimpleNamespace(track_id=track_id, keypoints=keypoints, bbox=np.array(box))


class FallRulesTests(unittest.TestCase):
    def setUp(self):
        self.monitor = RuleFallMonitor(load_config())

    def test_fast_transition_alerts_before_person_can_disappear(self):
        self.monitor.update(0, [pose(45, 0)])
        self.monitor.update(0.2, [pose(55, 40)])
        result, = self.monitor.update(0.4, [pose(73, 68)])
        self.assertTrue(result.alert)
        self.assertEqual(result.reason, "rules_fast_fall")
        self.monitor.update(0.6, [])
        result, = self.monitor.update(0.8, [pose(73, 68)])
        self.assertTrue(result.is_fall)
        self.assertFalse(result.alert)

    def test_sustained_fall_survives_brief_occlusion_without_counting_it(self):
        self.monitor.update(0, [pose(45, 0)])
        candidate, = self.monitor.update(0.2, [pose(65, 65)])
        self.assertTrue(candidate.suspected)
        self.monitor.update(0.4, [pose(65, 65)])
        self.monitor.update(0.6, [pose(65, 65, hidden=(5, 6))])
        resumed, = self.monitor.update(0.8, [pose(65, 55, hidden=(5,))])
        self.assertFalse(resumed.alert)
        self.assertAlmostEqual(resumed.confirmation_seconds, 0.2)
        result, = self.monitor.update(1.0, [pose(65, 55, hidden=(5,))])
        self.assertTrue(result.alert)
        self.assertEqual(result.reason, "rules_sustained_fall")

    def test_long_occlusion_discards_pending_suspicion(self):
        self.monitor.update(0, [pose(45, 0)])
        self.monitor.update(0.2, [pose(65, 65)])
        self.monitor.update(0.4, [])
        self.monitor.update(0.6, [])
        result, = self.monitor.update(0.8, [pose(65, 65)])
        self.assertFalse(result.suspected)

    def test_sitting_and_another_person_already_lying_do_not_alert(self):
        for index in range(6):
            results = self.monitor.update(index / 5, [pose(70 if index else 45, 20),
                                                      pose(75, 85, track_id=2)])
            self.assertFalse(any(result.suspected or result.alert for result in results))

    def test_two_second_fall_uses_the_earlier_upright_reference(self):
        standing_box = (40, 0, 75, 100)
        self.monitor.update(0, [pose(48, 15, box=standing_box)])
        for index in range(1, 10):
            hip_y = 48 + 2 * index
            angle = 34 + 3 * index
            result, = self.monitor.update(index / 5, [pose(hip_y, min(angle, 59), box=standing_box)])
            self.assertFalse(result.alert)
        candidate, = self.monitor.update(2, [pose(73, 63, box=standing_box)])
        self.assertTrue(candidate.suspected)
        self.monitor.update(2.2, [pose(74, 65, box=standing_box)])
        result, = self.monitor.update(2.4, [pose(75, 66, box=standing_box)])
        self.assertTrue(result.alert)
        self.assertEqual(result.reason, "rules_sustained_fall")

    def test_low_wide_box_confirms_even_if_shoulders_are_hidden(self):
        for index in range(11):
            angle = 0 if index == 0 else 40
            self.monitor.update(index / 5, [pose(48 + index, angle, box=(40, 0, 75, 100))])
        low_box = pose(78, 85, hidden=(5, 6), box=(20, 68, 105, 100))
        candidate, = self.monitor.update(2.4, [low_box])
        self.assertTrue(candidate.suspected)
        for timestamp in (2.6, 2.8, 3.0):
            result, = self.monitor.update(timestamp, [low_box])
            self.assertFalse(result.alert)
        result, = self.monitor.update(3.2, [low_box])
        self.assertTrue(result.alert)
        self.assertEqual(result.reason, "rules_low_box")

    def test_low_wide_box_requires_previous_upright_person_of_same_id(self):
        for index in range(7):
            results = self.monitor.update(index / 5, [
                pose(48, 0, box=(40, 0, 75, 100)),
                pose(78, 85, track_id=2, hidden=(5, 6), box=(20, 68, 105, 100)),
            ])
            self.assertFalse(any(result.suspected or result.alert for result in results))
