const ANIM_TALULAH = {
  fps: 30, baseCanvas: 1000, drawH: 186,
  dir: 'images/Talulah/anim/',
  actions: {
    start: { prefix: 'Start', pad: 2, frames: 31, rect: [218, 312, 602, 488], anchor: [519, 800] },
    idle: { prefix: 'Idle', pad: 3, frames: 145, rect: [267, 394, 558, 405], anchor: [546, 800] },
    attack: { prefix: 'Attack', pad: 2, frames: 37, hitFrame: 11, rect: [260, 214, 599, 633], anchor: [559.5, 800] },
    begin: { prefix: 'Skill_3_Begin', pad: 2, frames: 19, rect: [261, 228, 605, 572], anchor: [563.5, 800] },
    loop: { prefix: 'Skill_3_Loop', pad: 2, frames: 73, rect: [287, 394, 582, 406], anchor: [578, 800] },
    end: { prefix: 'Skill_3_End', pad: 2, frames: 22, rect: [268, 326, 598, 485], anchor: [567, 800] },
  },
};