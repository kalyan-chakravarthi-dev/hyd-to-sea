import { Engine, VIEW_W, VIEW_H } from '../engine'
import {
  FLOOR, MOM, PAL, VENDOR, box, drawChaiStall, drawPerson, drawBed, drawBuilding, drawConsulate, drawDesk, drawFan, drawInterior, drawRickshaw,
  drawStreetLamp, drawSuitcase, drawWindow, skyBands, OFFICER, type Ctx,
} from '../art'
import { drawText } from '../pixelFont'
import { isV2 } from '../version'
import { drawCharminar, drawDustShaft, drawGlow, drawPowerLines } from '../art2'
import {
  QUEUE_LOOKS, drawBin, drawCandle, drawChaiStallV2, drawDog, drawElecBox, drawFanV2, drawFence, drawFlagUS, drawGateDoubles,
  drawGuardBooth, drawHouse, drawIndiaMap, drawLampV2, drawPlantPot, drawRickshawV2, drawShopV2, drawShutterShop, drawSidewalk, drawSitter,
  drawStanchions, drawStool, drawTree,
} from '../art3'
import { lerpColor } from '../art'
import { game } from '../state'
import { sfx, type Surface } from '../audio'
import { STUDY_ENERGY } from '../minigames/Flashcards'
import { WalkScene } from './WalkScene'

const ROOM_W = 300

/** Act 1: bedroom -> bustling street -> US Consulate. */
export class IndiaScene extends WalkScene {
  protected readonly worldW = 980
  private pal = PAL.india
  private rickshaws = [
    { x: 340, speed: 34, dir: 1 as 1 | -1 },
    { x: 780, speed: 46, dir: -1 as 1 | -1 },
    { x: 560, speed: 28, dir: 1 as 1 | -1 },
  ]

  protected onEnter(): void {
    this.things = [
      { id: 'mom', x: 236, y: 110, w: 56, h: 38, label: 'Talk to Mom', use: () => this.open('dialogue', { npc: 'mom' }) },
      {
        id: 'bed', x: 36, y: 112, w: 116, h: 36,
        label: () => (game.flag('packed') ? 'Sleep' : 'Pack suitcases'),
        use: () => {
          if (!game.flag('packed')) return this.open('packer')
          game.sleep(game.has('bedding') ? 15 : 0)
          this.say(`Day ${game.get().day}. Energy restored.`)
        },
      },
      {
        id: 'desk', x: 188, y: 112, w: 48, h: 36, label: 'Study',
        use: () => (game.get().energy < STUDY_ENERGY ? this.say('Too tired to study.\nGet some chai or sleep.') : this.open('study')),
      },
      {
        id: 'chai', x: 452, y: 106, w: 70, h: 42, label: 'Chai (Rs 20)',
        use: () => {
          if (!game.spend(20)) return this.say('Not enough rupees for chai.')
          game.addEnergy(20)
          sfx.sip()
          this.say('Hot chai! Energy +20')
        },
      },
      {
        id: 'consulate', x: 842, y: 110, w: 26, h: 38, label: 'Visa interview',
        use: () => (game.flag('packed') ? this.open('visa') : this.say('Pack your suitcases first.\nCheck the bed.')),
      },
    ]
  }

  protected surfaceAt(x: number): Surface {
    return x < ROOM_W ? 'wood' : 'stone'
  }

  protected tick(dt: number): void {
    for (const r of this.rickshaws) {
      r.x += r.speed * r.dir * dt
      if (r.dir === 1 && r.x > this.worldW + 60) r.x = ROOM_W + 10
      if (r.dir === -1 && r.x < ROOM_W - 30) r.x = this.worldW + 30
    }
  }

  protected drawBackground(ctx: Ctx, engine: Engine): void {
    if (isV2()) return this.drawBackgroundV2(ctx, engine)
    const p = this.pal
    const ox = engine.camera.ox
    skyBands(ctx, p.skyTop, p.skyBot, FLOOR, 10)
    box(ctx, 250 - ox * 0.1, 26, 26, 26, '#fff0b8')
    // far + mid skyline parallax
    for (let i = 0; i < 14; i++) {
      const w = 26 + ((i * 7) % 18)
      drawBuilding(ctx, i * 60 - Math.round(ox * 0.3) - 20, FLOOR, w, 48 + ((i * 13) % 30), p.far, '#ffd98a', 100 + i)
    }
    for (let i = 0; i < 10; i++) {
      const w = 34 + ((i * 11) % 20)
      drawBuilding(ctx, i * 96 - Math.round(ox * 0.6) - 30, FLOOR, w, 38 + ((i * 17) % 26), p.mid, '#ffe3a0', 200 + i)
    }
  }

  // ------------------------------------------------------------ v2

  private static readonly SHOPS_LAMPS = [352, 592, 738]

  private drawBackgroundV2(ctx: Ctx, engine: Engine): void {
    const ox = engine.camera.ox
    const t = engine.time
    // dusty mauve -> amber -> pale gold sky
    const bands = 18
    for (let i = 0; i < bands; i++) {
      const k = i / (bands - 1)
      const c = k < 0.55 ? lerpColor('#c8939a', '#eca66a', k / 0.55) : lerpColor('#eca66a', '#fbd88c', (k - 0.55) / 0.45)
      box(ctx, 0, Math.floor((FLOOR / bands) * i), VIEW_W, Math.ceil(FLOOR / bands) + 1, c)
    }
    drawGlow(ctx, 236 - Math.round(ox * 0.05), 96, 80, '255, 214, 150', 0.5)
    // hazy far skyline
    const far = lerpColor('#b8847e', '#ecb27a', 0.45)
    for (let i = Math.floor((ox * 0.2) / 70) - 1; i < Math.floor((ox * 0.2) / 70) + 6; i++) {
      drawHouse(ctx, i * 70 - Math.round(ox * 0.2), FLOOR, 44 + ((i * 7) % 4) * 6, 52 + ((i * 13) % 5) * 9, far, lerpColor(far, '#ffffff', 0.15), 700 + i, { lit: 0 })
    }
    drawCharminar(ctx, 150 - Math.round(ox * 0.12), FLOOR, '#d09a6c', '#e8b98a', '#a06848')
    ctx.fillStyle = 'rgba(238, 176, 130, 0.30)'
    ctx.fillRect(0, 56, VIEW_W, FLOOR - 56)
    const bodies = ['#c9958a', '#b8826e', '#d6a47a', '#a8847a']
    const k = 0.4
    for (let i = Math.floor((ox * k) / 82) - 1; i < Math.floor((ox * k) / 82) + 6; i++) {
      const bi = ((i % 4) + 4) % 4
      drawHouse(ctx, i * 82 - Math.round(ox * k), FLOOR, 56 + ((i * 11) % 3) * 8, 42 + ((i * 17) % 4) * 6, bodies[bi], '#7a5a50', 800 + i, { tank: bi % 2 === 0, dish: bi === 1, balcony: bi === 2, ac: bi === 3, lit: 0.3 })
      if (i % 2 === 0) drawTree(ctx, i * 82 + 66 - Math.round(ox * k), FLOOR, 54, '#7a8040', '#9a9a50', '#5a6232')
    }
    ctx.fillStyle = 'rgba(244, 190, 140, 0.18)'
    ctx.fillRect(0, 70, VIEW_W, FLOOR - 70)
    drawPowerLines(ctx, ox, t, 0.85, '#3a2414', '#4a2c18')
  }

  private drawWorldV2(ctx: Ctx, engine: Engine): void {
    const t = engine.time
    const ox = engine.camera.ox
    const sx = (x: number) => Math.round(x - ox)
    drawSidewalk(ctx, ox, '#c2a06c', '#a8865a', '#8a6a48', '#585058')
    for (let x = -(ox % 40); x < VIEW_W; x += 40) box(ctx, x, FLOOR + 26, 18, 1, '#d8c8a0')
    box(ctx, sx(420), FLOOR + 17, 22, 3, '#3a3238') // drain grate
    // street-front: apartment block, chai stall, tree + customers, shops
    drawElecBox(ctx, sx(306), FLOOR)
    drawHouse(ctx, sx(330), FLOOR, 104, 74, '#c8978a', '#7a5a50', 910, { tank: true, balcony: true, ac: true, lit: 0.4 })
    drawChaiStallV2(ctx, sx(442), FLOOR, t, () => drawPerson(ctx, sx(498), FLOOR - 52, VENDOR, -1, 0, false))
    drawTree(ctx, sx(572), FLOOR, 58, '#6f7a3a', '#8e9a4a', '#4e5a2a')
    drawStool(ctx, sx(538), FLOOR, '#d9606a')
    drawStool(ctx, sx(556), FLOOR, '#4fa88a')
    drawStool(ctx, sx(574), FLOOR, '#d9606a')
    const [a, b, c] = QUEUE_LOOKS
    drawSitter(ctx, sx(539), FLOOR, a, 1, t, 1)
    drawSitter(ctx, sx(558), FLOOR, b, -1, t, 2)
    drawSitter(ctx, sx(574), FLOOR, c, -1, t, 3)
    drawShopV2(ctx, sx(598), FLOOR, 70, 78, '#7aa89a', '#c8503a', '#e8c8a0', t, 31, VENDOR)
    drawShutterShop(ctx, sx(674), FLOOR, 56, 68, '#b8885a')
    drawDog(ctx, sx(742), FLOOR, t)
    drawBin(ctx, sx(758), FLOOR)
    for (const lx of IndiaScene.SHOPS_LAMPS) drawLampV2(ctx, sx(lx), FLOOR, true, t)
    // ---- US consulate: building, flag, fence, gate, guards, booth and visa queue
    drawHouse(ctx, sx(782), FLOOR, 210, 100, '#d6c4a0', '#bfa982', 920, { lit: 0, winDark: '#4a4e58' })
    box(ctx, sx(782), FLOOR - 100, 210, 1, '#efe2c2')
    drawFence(ctx, sx(770), 52, FLOOR)
    drawFence(ctx, sx(940), 90, FLOOR)
    box(ctx, sx(808) - 1, FLOOR - 58, 2, 58, '#9aa0aa')
    drawFlagUS(ctx, sx(808), FLOOR - 118, t)
    drawGateDoubles(ctx, sx(826), FLOOR)
    box(ctx, sx(828), FLOOR - 52, 54, 7, '#27395c')
    drawText(ctx, 'CONSULATE', sx(832), FLOOR - 51, '#f6e7b4')
    drawGuardBooth(ctx, sx(904), FLOOR, t)
    drawPerson(ctx, sx(802), FLOOR - 32, { skin: '#b9794f', hair: '#14100c', shirt: '#8a8a58', pants: '#6a6a42', hd: { hair: 'cap', hat: '#8a8a58', badge: true, beard: true, shoe: '#14100c' } }, 1, 0, false)
    drawPerson(ctx, sx(884), FLOOR - 32, OFFICER, 1, 0, false)
    for (let i = 0; i < 4; i++) drawPerson(ctx, sx(912 + i * 18) - (i === 0 ? 0 : 0), FLOOR - 32, QUEUE_LOOKS[i], -1, 0, false)
    drawStanchions(ctx, [906, 926, 946, 966, 986].map(sx), FLOOR)
    drawPlantPot(ctx, sx(762), FLOOR)

    // ---- bedroom, drawn over the street so it reads as a room
    this.drawRoomV2(ctx, sx, t)
  }

  private drawRoomV2(ctx: Ctx, sx: (x: number) => number, t: number): void {
    const x0 = Math.max(0, sx(0))
    const x1 = Math.min(VIEW_W, sx(ROOM_W))
    if (x1 <= x0) return
    ctx.save()
    ctx.beginPath()
    ctx.rect(x0, 0, x1 - x0, VIEW_H)
    ctx.clip()
    box(ctx, sx(0), 0, ROOM_W, FLOOR, '#dcba88')
    box(ctx, sx(0), 0, ROOM_W, 8, '#c4a074')
    box(ctx, sx(0), FLOOR - 52, ROOM_W, 52, '#b5583a')
    box(ctx, sx(0), FLOOR - 54, ROOM_W, 2, '#8a3f28')
    for (let i = 0; i < 16; i++) box(ctx, sx(i * 19 + 3), FLOOR - 50 + ((i * 7) % 30), 4, 3, '#a64e32')
    box(ctx, sx(0), FLOOR, ROOM_W, VIEW_H - FLOOR, '#9a7650')
    for (let x = 0; x < ROOM_W; x += 19) box(ctx, sx(x), FLOOR, 1, VIEW_H - FLOOR, '#86643f')
    box(ctx, sx(0), FLOOR + 11, ROOM_W, 1, '#86643f')
    box(ctx, sx(0), FLOOR + 24, ROOM_W, 1, '#86643f')
    box(ctx, sx(0), FLOOR - 3, ROOM_W, 3, '#6a4430')
    // window with curtains and a hazy street outside
    box(ctx, sx(212), 26, 38, 34, '#7a4a28')
    box(ctx, sx(214), 28, 34, 30, '#ffe3a0')
    box(ctx, sx(214), 44, 34, 14, '#f0c070')
    box(ctx, sx(218), 38, 8, 20, '#e2a860')
    box(ctx, sx(234), 42, 10, 16, '#d49a50')
    drawTree(ctx, sx(240), 58, 22, '#b89a4a', '#c8aa5a', '#9a7e3a')
    box(ctx, sx(230), 28, 1, 30, '#7a4a28')
    box(ctx, sx(214), 43, 34, 1, '#7a4a28')
    box(ctx, sx(208), 24, 46, 2, '#5a3418')
    box(ctx, sx(208), 26, 6, 36, '#c8785a')
    box(ctx, sx(248), 26, 6, 36, '#c8785a')
    for (let i = 0; i < 36; i += 4) {
      box(ctx, sx(209), 26 + i, 1, 3, '#a85a40')
      box(ctx, sx(250), 26 + i, 1, 3, '#a85a40')
    }
    drawIndiaMap(ctx, sx(150), 36)
    drawFanV2(ctx, sx(110), 0, t)
    drawBed(ctx, sx(40), FLOOR)
    drawSuitcase(ctx, sx(112), FLOOR, true, '#d9532b')
    drawSuitcase(ctx, sx(142), FLOOR, true, '#2f7fb5')
    box(ctx, sx(119), FLOOR - 19, 9, 6, '#b8c2cc') // pressure cooker nestled in the red case
    box(ctx, sx(118), FLOOR - 21, 11, 2, '#8a95a3')
    box(ctx, sx(128), FLOOR - 19, 5, 2, '#3a3a40')
    drawDesk(ctx, sx(190), FLOOR, t)
    drawCandle(ctx, sx(213), FLOOR - 20, t)
    // open door with warm evening light beyond
    box(ctx, sx(270), 18, 30, FLOOR - 18, '#6b3a1d')
    box(ctx, sx(274), 22, 24, FLOOR - 22, '#f0a45a')
    box(ctx, sx(274), 22, 24, 14, '#f7c27a')
    drawGlow(ctx, sx(286), FLOOR - 30, 36, '255, 170, 80', 0.4)
    box(ctx, sx(262), 22, 14, FLOOR - 22, '#8a5a30') // the open leaf
    box(ctx, sx(264), 26, 10, 36, '#9a6a3a')
    box(ctx, sx(264), 68, 10, 40, '#9a6a3a')
    box(ctx, sx(274), 62, 2, 4, '#c8c0a8')
    drawPlantPot(ctx, sx(246), FLOOR)
    drawPerson(ctx, sx(252), FLOOR - 32, MOM, -1, 0, false)
    ctx.restore()
  }

  protected drawForeground(ctx: Ctx, engine: Engine): void {
    if (!isV2()) return
    const t = engine.time
    const sx = (x: number) => Math.round(x - engine.camera.ox)
    // autorickshaws drive along the road in front of the pavement
    ctx.save()
    ctx.beginPath()
    ctx.rect(Math.max(0, sx(ROOM_W)), 0, VIEW_W, VIEW_H)
    ctx.clip()
    for (const r of this.rickshaws) drawRickshawV2(ctx, sx(r.x) - 29, VIEW_H - 3, t, r.dir)
    ctx.restore()
    if (sx(ROOM_W) <= 0) return
    // late-afternoon light pours through the window and catches the dust
    drawDustShaft(ctx, sx(214), 28, 34, 30, t)
    // the laptop screen throws a little cool light over the desk
    drawGlow(ctx, sx(203), FLOOR - 24, 16, '111, 208, 255', 0.22)
    // warm wash over the room
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = 'rgba(255, 160, 60, 0.05)'
    ctx.fillRect(Math.max(0, sx(0)), 0, Math.max(0, Math.min(VIEW_W, sx(ROOM_W)) - Math.max(0, sx(0))), FLOOR)
    ctx.restore()
  }

  protected drawWorld(ctx: Ctx, engine: Engine): void {
    if (isV2()) return this.drawWorldV2(ctx, engine)
    const p = this.pal
    const t = engine.time
    const ox = engine.camera.ox
    const sx = (x: number) => Math.round(x - ox)

    // street ground
    box(ctx, 0, FLOOR, VIEW_W, 40, p.ground)
    box(ctx, 0, FLOOR, VIEW_W, 2, p.groundLine)
    for (let x = -((ox) % 24); x < VIEW_W; x += 24) box(ctx, x, FLOOR + 14, 12, 2, p.groundLine)
    // road lane (behind the player) with moving rickshaws
    box(ctx, 0, FLOOR - 9, VIEW_W, 9, '#6a3216')
    for (const r of this.rickshaws) drawRickshaw(ctx, sx(r.x), FLOOR - 1, t, r.dir)

    drawChaiStall(ctx, sx(460), FLOOR, t)
    drawPerson(ctx, sx(512), FLOOR - 32, VENDOR, -1, 0, false)
    for (const lx of [380, 520, 690, 780]) drawStreetLamp(ctx, sx(lx), FLOOR)
    drawConsulate(ctx, sx(790), FLOOR)
    drawText(ctx, 'CONSULATE', sx(790) + 29, FLOOR - 51, '#f6e7b4')

    // bedroom interior, drawn over the street so it reads as a room
    drawInterior(ctx, sx(0), sx(ROOM_W), p.wall, p.wallDark, '#8a5a30', '#a8743f')
    drawWindow(ctx, sx(214), 28, 34, 30, '#ffd98a', '#8a4118')
    drawFan(ctx, sx(120), 0, t)
    drawBed(ctx, sx(40), FLOOR)
    drawSuitcase(ctx, sx(112), FLOOR, true, '#d9532b')
    drawSuitcase(ctx, sx(142), FLOOR, true, '#2f7fb5')
    drawDesk(ctx, sx(190), FLOOR, t)
    // poster
    box(ctx, sx(12), 34, 20, 26, '#2f7fb5')
    box(ctx, sx(14), 36, 16, 12, '#f0b84a')
    box(ctx, sx(14), 50, 16, 2, '#fff3d6')
    box(ctx, sx(14), 54, 10, 2, '#fff3d6')
    drawPerson(ctx, sx(254), FLOOR - 32, MOM, -1, 0, false)
    // doorway frame at the room's edge
    box(ctx, sx(ROOM_W) - 3, 0, 3, FLOOR, '#6b3a1d')
  }
}
