const ANIM_TALULAH = {
  fps: 30, baseCanvas: 500, drawH: 458.13,
  dir: 'images/anim/Talulah/',
  actions: {
    start: { prefix: 'Start', pad: 2, frames: 31, rect: [0, 0, 500, 500], anchor: [280, 400] },
    idle: { prefix: 'Idle', pad: 3, frames: 145, rect: [0, 0, 500, 500], anchor: [280, 400] },
    attack: { prefix: 'Attack', pad: 2, frames: 37, hitFrame: 11, rect: [0, 0, 500, 500], anchor: [280, 400] },
    begin: { prefix: 'Skill_3_Begin', pad: 2, frames: 19, rect: [0, 0, 500, 500], anchor: [280, 400] },
    loop: { prefix: 'Skill_3_Loop', pad: 2, frames: 73, rect: [0, 0, 500, 500], anchor: [280, 400] },
    end: { prefix: 'Skill_3_End', pad: 2, frames: 22, rect: [0, 0, 500, 500], anchor: [280, 400] },
  },
};