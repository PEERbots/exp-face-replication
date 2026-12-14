// src/config/conditionConfig.ts

/**
 * ============================================================================
 * 3D STIMULI & CONDITION CONFIGURATION
 * ============================================================================
 * Defines study metadata, default baseline 3D rig channel settings, and the list
 * of 3D face stimulus conditions (GLB models & parameter adjustments).
 */

export const EXPERIMENT_META = {
  studyTitle: 'Human Perception of Expressive 3D Robot Faces',
  studyId: 'vizij_robot_face_study_v1',
  estimatedDurationMinutes: 30,
  minScreenWidthPx: 1024,
  allowMobile: false,
};

export type ExperimentVariant = 'static' | 'dynamic';

type BaseConditionId =
  | 'baseline'
  | 'blue_eyes'
  | 'cheeks'
  | 'close_eyes'
  | 'ears'
  | 'eyebrows'
  | 'eyelids'
  | 'hair'
  | 'iris'
  | 'no_mouth'
  | 'no_pupils'
  | 'nose'
  | 'oval_eyes'
  | 'raised_eyes'
  | 'small_eyes'
  | 'white_face'
  | 'far_eyes';

// The static variant mirrors the same 17 conditions/adjustments but on
// face_baseline.glb with no embedded performance animation, so the two
// studies' rows stay distinguishable once they land in the same database.
export type ConditionId = `dynamic_${BaseConditionId}` | `static_${BaseConditionId}`;

export const FIXED_VISUAL_SETTINGS: {
  spacingDensity: 'compact' | 'comfortable' | 'spacious';
  contrastRatio: 'normal' | 'high';
  showVisualGuides: boolean;
  guidelineTitle: string;
} = {
  spacingDensity: 'comfortable',
  contrastRatio: 'normal',
  showVisualGuides: false,
  guidelineTitle: 'Standard Layout'
};



export interface RobotFaceStimulus {
  stimulusId: string;
  glbUrl: string;
  adjustments: Record<string, number>;
  displayType?: 'circular' | 'rectangular' | 'paper_robot' | 'paper_robot_white' | 'none';
  defaultAnimationId?: string;
  canvasBgColor?: 'dark' | 'white';
}

export const DYNAMIC_ROBOT_FACES: RobotFaceStimulus[] = [
  {
    stimulusId: 'dynamic_baseline',
    glbUrl: '/faces/face_animation.glb',
    defaultAnimationId: 'face1',
    adjustments: {
    }
  },
  {
    stimulusId: 'dynamic_blue_eyes',
    glbUrl: '/faces/face_animation.glb',
    defaultAnimationId: 'face1',
    adjustments: {
      'rig/study-rig-eye-test/propsrig/l_sclera/color/r': 0.0,
      'rig/study-rig-eye-test/propsrig/l_sclera/color/g': 0.5,
      'rig/study-rig-eye-test/propsrig/l_sclera/color/b': 1.0,
      'rig/study-rig-eye-test/propsrig/l_sclera/opacity/value': 1.0,
      'rig/study-rig-eye-test/propsrig/r_sclera/color/r': 0.0,
      'rig/study-rig-eye-test/propsrig/r_sclera/color/g': 0.5,
      'rig/study-rig-eye-test/propsrig/r_sclera/color/b': 1.0,
      'rig/study-rig-eye-test/propsrig/r_sclera/opacity/value': 1.0
    }
  },
  {
    stimulusId: 'dynamic_cheeks',
    glbUrl: '/faces/face_animation.glb',
    defaultAnimationId: 'face1',
    adjustments: {
      'rig/study-rig-eye-test/propsrig/cylinder001/opacity/value': 1.0,
      'rig/study-rig-eye-test/propsrig/cylinder002/opacity/value': 1.0
    }
  },
  {
    stimulusId: 'dynamic_close_eyes',
    glbUrl: '/faces/face_animation.glb',
    defaultAnimationId: 'face1',
    adjustments: {
      'rig/study-rig-eye-test/propsrig/l_eyecontrol/translation/x': 0.55,
      'rig/study-rig-eye-test/propsrig/r_eyecontrol/translation/x': -0.5
    }
  },
  {
    stimulusId: 'dynamic_ears',
    glbUrl: '/faces/face_animation.glb',
    defaultAnimationId: 'face1',
    adjustments: {
      'rig/study-rig-eye-test/propsrig/plane006/opacity/value': 1.0,
      'rig/study-rig-eye-test/propsrig/plane007/opacity/value': 1.0,
      'rig/study-rig-eye-test/propsrig/plane008/opacity/value': 1.0,
      'rig/study-rig-eye-test/propsrig/plane009/opacity/value': 1.0
    }
  },
  {
    stimulusId: 'dynamic_eyebrows',
    glbUrl: '/faces/face_animation.glb',
    defaultAnimationId: 'face1',
    adjustments: {
      'rig/study-rig-eye-test/propsrig/lbrow/opacity/value': 1.0,
      'rig/study-rig-eye-test/propsrig/rbrow/opacity/value': 1.0,
      'rig/study-rig-eye-test/propsrig/lbrow/scale/x': 1,
      'rig/study-rig-eye-test/propsrig/lbrow/scale/z': 1.5,
      'rig/study-rig-eye-test/propsrig/rbrow/scale/x': 1,
      'rig/study-rig-eye-test/propsrig/rbrow/scale/z': 1.5,
      'rig/study-rig-eye-test/propsrig/lbrow/bendup/value': 0,
      'rig/study-rig-eye-test/propsrig/rbrow/bendup/value': 0
    }
  },
  {
    stimulusId: 'dynamic_eyelids',
    glbUrl: '/faces/face_animation.glb',
    defaultAnimationId: 'face1',
    adjustments: {
      'rig/study-rig-eye-test/propsrig/l_tlid/curvedn/value': 0.85,
      'rig/study-rig-eye-test/propsrig/l_tlid/lid_updn/value': 0.85,
      'rig/study-rig-eye-test/propsrig/r_tlid/curvedn/value': 0.85,
      'rig/study-rig-eye-test/propsrig/r_tlid/lid_updn/value': 0.85
    }
  },
  {
    stimulusId: 'dynamic_hair',
    glbUrl: '/faces/face_animation.glb',
    defaultAnimationId: 'face1',
    adjustments: {
      'rig/study-rig-eye-test/propsrig/plane005/opacity/value': 1.0
    }
  },
  {
    stimulusId: 'dynamic_iris',
    glbUrl: '/faces/face_animation.glb',
    defaultAnimationId: 'face1',
    adjustments: {
      'rig/study-rig-eye-test/propsrig/l_iris/color/r': 0.0,
      'rig/study-rig-eye-test/propsrig/l_iris/color/g': 0.5,
      'rig/study-rig-eye-test/propsrig/l_iris/color/b': 1.0,
      'rig/study-rig-eye-test/propsrig/l_iris/opacity/value': 1.0,
      'rig/study-rig-eye-test/propsrig/r_iris/color/r': 0.0,
      'rig/study-rig-eye-test/propsrig/r_iris/color/g': 0.5,
      'rig/study-rig-eye-test/propsrig/r_iris/color/b': 1.0,
      'rig/study-rig-eye-test/propsrig/r_iris/opacity/value': 1.0
    }
  },
  {
    stimulusId: 'dynamic_no_mouth',
    glbUrl: '/faces/face_animation.glb',
    defaultAnimationId: 'face1',
    adjustments: {
      'rig/study-rig-eye-test/propsrig/mouth/opacity/value': 0.0,
      'rig/study-rig-eye-test/propsrig/mouthblack/opacity/value': 0.0,
      'rig/study-rig-eye-test/propsrig/topteeth/opacity/value': 0.0,
      'rig/study-rig-eye-test/propsrig/bottom_teeth/opacity/value': 0.0
    }
  },
  {
    stimulusId: 'dynamic_no_pupils',
    glbUrl: '/faces/face_animation.glb',
    defaultAnimationId: 'face1',
    adjustments: {
      'rig/study-rig-eye-test/propsrig/l_pupil/opacity/value': 0.0,
      'rig/study-rig-eye-test/propsrig/r_pupil/opacity/value': 0.0,
      'rig/study-rig-eye-test/propsrig/l_iris/opacity/value': 0.0,
      'rig/study-rig-eye-test/propsrig/r_iris/opacity/value': 0.0
    }
  },
  {
    stimulusId: 'dynamic_nose',
    glbUrl: '/faces/face_animation.glb',
    defaultAnimationId: 'face1',
    adjustments: {
      'rig/study-rig-eye-test/propsrig/cylinder/opacity/value': 1.0
    }
  },
  {
    stimulusId: 'dynamic_oval_eyes',
    glbUrl: '/faces/face_animation.glb',
    defaultAnimationId: 'face1',
    adjustments: {
      'rig/study-rig-eye-test/propsrig/l_lidgeo/scale/z': 1.5,
      'rig/study-rig-eye-test/propsrig/l_blid/scale/z': 1.5,
      'rig/study-rig-eye-test/propsrig/l_tlid/scale/z': 1.5,
      'rig/study-rig-eye-test/propsrig/r_lidgeo/scale/z': 1.5,
      'rig/study-rig-eye-test/propsrig/r_blid/scale/z': 1.5,
      'rig/study-rig-eye-test/propsrig/r_tlid/scale/z': 1.5,
      'rig/study-rig-eye-test/propsrig/r_sclera/scale/z': 1.5,
      'rig/study-rig-eye-test/propsrig/l_pupil/translation/z': 0.2,
      'rig/study-rig-eye-test/propsrig/r_pupil/translation/z': 0.2
    }
  },
  {
    stimulusId: 'dynamic_raised_eyes',
    glbUrl: '/faces/face_animation.glb',
    defaultAnimationId: 'face1',
    adjustments: {
      'rig/study-rig-eye-test/propsrig/l_eyecontrol/translation/z': 1.0,
      'rig/study-rig-eye-test/propsrig/r_eyecontrol/translation/z': 1.0
    }
  },
  {
    stimulusId: 'dynamic_small_eyes',
    glbUrl: '/faces/face_animation.glb',
    defaultAnimationId: 'face1',
    adjustments: {
      'rig/study-rig-eye-test/propsrig/l_eyecontrol/scale/x': 0.5,
      'rig/study-rig-eye-test/propsrig/l_eyecontrol/scale/y': 0.5,
      'rig/study-rig-eye-test/propsrig/l_eyecontrol/scale/z': 0.5,
      'rig/study-rig-eye-test/propsrig/r_eyecontrol/scale/x': 0.5,
      'rig/study-rig-eye-test/propsrig/r_eyecontrol/scale/y': 0.5,
      'rig/study-rig-eye-test/propsrig/r_eyecontrol/scale/z': 0.5
    }
  },
  {
    stimulusId: 'dynamic_white_face',
    glbUrl: '/faces/face_animation.glb',
    defaultAnimationId: 'face1',
    adjustments: {
      'rig/study-rig-eye-test/propsrig/facegeo/color/r': 100,
      'rig/study-rig-eye-test/propsrig/facegeo/color/g': 100,
      'rig/study-rig-eye-test/propsrig/facegeo/color/b': 100,
      'rig/study-rig-eye-test/propsrig/bg_geo/color/r': 100,
      'rig/study-rig-eye-test/propsrig/bg_geo/color/g': 100,
      'rig/study-rig-eye-test/propsrig/bg_geo/color/b': 100,
      'rig/study-rig-eye-test/propsrig/mouthblack/color/r': 0.0,
      'rig/study-rig-eye-test/propsrig/mouthblack/color/g': 0.0,
      'rig/study-rig-eye-test/propsrig/mouthblack/color/b': 0.0
    },
    displayType: 'paper_robot_white',
    canvasBgColor: 'white',
  },
  {
    stimulusId: 'dynamic_far_eyes',
    glbUrl: '/faces/face_animation.glb',
    defaultAnimationId: 'face1',
    adjustments: {
      'rig/study-rig-eye-test/propsrig/l_eyecontrol/translation/x': 1.1,
      'rig/study-rig-eye-test/propsrig/r_eyecontrol/translation/x': -1.0
    }
  }
];

// Same 17 conditions and rig adjustments as the dynamic set, but on
// face_baseline.glb (the file the embedded-animation fixes were never
// applied to and never needed to be) with no defaultAnimationId, so the
// face never animates. Derived from DYNAMIC_ROBOT_FACES rather than
// hand-duplicated so the two variants can't silently drift apart.
export const STATIC_ROBOT_FACES: RobotFaceStimulus[] = DYNAMIC_ROBOT_FACES.map((face) => ({
  ...face,
  stimulusId: face.stimulusId.replace(/^dynamic_/, 'static_'),
  glbUrl: '/faces/face_baseline.glb',
  defaultAnimationId: undefined,
}));

// Kept for callers (AdminPreview, existing tests) that always want the
// canonical/dynamic condition set regardless of experiment variant.
export const ROBOT_FACES: RobotFaceStimulus[] = DYNAMIC_ROBOT_FACES;

export function getRobotFacesForVariant(variant: ExperimentVariant): RobotFaceStimulus[] {
  return variant === 'static' ? STATIC_ROBOT_FACES : DYNAMIC_ROBOT_FACES;
}
