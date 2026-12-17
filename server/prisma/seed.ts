import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const SEED_LEARNERS = [
  {
    username: 'pixel_aria',
    email: 'aria@gamedev.academy',
    displayName: 'Aria Pixel',
    avatarColor: '#ce82ff',
    avatarIcon: 'rocket',
    xp: 1840,
    weeklyXp: 130,
    level: 16,
    streak: 12,
    longestStreak: 19,
    league: 'Bronze',
    activeLanguage: 'gdscript',
    bio: 'Building a cozy 2D Metroidvania in Godot.',
  },
  {
    username: 'kyle_shaders',
    email: 'kyle@gamedev.academy',
    displayName: 'Kyle Vance',
    avatarColor: '#1cb0f6',
    avatarIcon: 'cpu',
    xp: 920,
    weeklyXp: 95,
    level: 8,
    streak: 6,
    longestStreak: 9,
    league: 'Bronze',
    activeLanguage: 'csharp',
    bio: 'C# & MonoGame enthusiast.',
  },
  {
    username: 'mika_lua',
    email: 'mika@gamedev.academy',
    displayName: 'Mika Sato',
    avatarColor: '#ff9600',
    avatarIcon: 'sparkles',
    xp: 640,
    weeklyXp: 70,
    level: 6,
    streak: 4,
    longestStreak: 7,
    league: 'Bronze',
    activeLanguage: 'lua',
    bio: 'Making retro arcade games in Lua & LÖVE2D.',
  },
  {
    username: 'dev_marcus',
    email: 'marcus@gamedev.academy',
    displayName: 'Marcus Chen',
    avatarColor: '#58cc02',
    avatarIcon: 'gamepad',
    xp: 410,
    weeklyXp: 45,
    level: 4,
    streak: 2,
    longestStreak: 5,
    league: 'Bronze',
    activeLanguage: 'javascript',
    bio: 'HTML5 Canvas & JavaScript platformer builder.',
  },
  {
    username: 'zoe_obby',
    email: 'zoe@gamedev.academy',
    displayName: 'Zoe Sparks',
    avatarColor: '#ff4b4b',
    avatarIcon: 'flame',
    xp: 1450,
    weeklyXp: 280,
    level: 13,
    streak: 14,
    longestStreak: 14,
    league: 'Silver',
    activeLanguage: 'luau',
    bio: 'Luau scripter & obstacle course designer.',
  },
  {
    username: 'noah_blocks',
    email: 'noah@gamedev.academy',
    displayName: 'Noah Sterling',
    avatarColor: '#ffc800',
    avatarIcon: 'trophy',
    xp: 2650,
    weeklyXp: 520,
    level: 23,
    streak: 21,
    longestStreak: 30,
    league: 'Gold',
    activeLanguage: 'python',
    bio: 'Teaching 2D game physics with Python & Scratch.',
  },
];

async function main() {
  const passwordHash = await bcrypt.hash('demo1234', 10);

  for (const bot of SEED_LEARNERS) {
    await prisma.user.upsert({
      where: { username: bot.username },
      update: {},
      create: {
        ...bot,
        passwordHash,
        isSeedBot: true,
      },
    });
  }

  const aria = await prisma.user.findUnique({ where: { username: 'pixel_aria' } });
  const marcus = await prisma.user.findUnique({ where: { username: 'dev_marcus' } });

  if (aria) {
    const existing = await prisma.savedProject.findFirst({
      where: { userId: aria.id, title: 'Starlight Collector (GDScript)' },
    });
    if (!existing) {
      await prisma.savedProject.create({
        data: {
          userId: aria.id,
          title: 'Starlight Collector (GDScript)',
          description: 'Move your CharacterBody2D hero with Arrow keys to collect glowing stars!',
          languageId: 'gdscript',
          canvasMode: 'freeform',
          likes: 42,
          code: `extends CharacterBody2D

@export var speed: float = 240.0
var score: int = 0

func _ready():
    print("Starlight Collector Ready!")
    spawn_coin(420, 180)
    spawn_coin(200, 300)
    spawn_coin(480, 310)

func _physics_process(delta):
    var dir = Vector2(0, 0)
    if Input.is_action_pressed("ui_right"):
        dir.x += 1
    if Input.is_action_pressed("ui_left"):
        dir.x -= 1
    if Input.is_action_pressed("ui_down"):
        dir.y += 1
    if Input.is_action_pressed("ui_up"):
        dir.y -= 1
    velocity = dir * speed
    move_and_slide()
`,
        },
      });
    }
  }

  if (marcus) {
    const existing = await prisma.savedProject.findFirst({
      where: { userId: marcus.id, title: 'Neon Bounce Arena (JavaScript)' },
    });
    if (!existing) {
      await prisma.savedProject.create({
        data: {
          userId: marcus.id,
          title: 'Neon Bounce Arena (JavaScript)',
          description: 'Classic bouncing neon orb with paddle control and score counter.',
          languageId: 'javascript',
          canvasMode: 'freeform',
          likes: 31,
          code: `const paddle = game.spawnRect({ x: 250, y: 350, w: 110, h: 16, color: '#1cb0f6', tag: 'paddle' });
const ball = game.spawnCircle({ x: 300, y: 120, r: 12, vx: 210, vy: 190, color: '#ffc800', tag: 'ball' });

game.onUpdate((dt) => {
  if (game.isKeyDown('ArrowLeft') || game.isKeyDown('a')) paddle.x -= 340 * dt;
  if (game.isKeyDown('ArrowRight') || game.isKeyDown('d')) paddle.x += 340 * dt;
  paddle.x = Math.max(0, Math.min(600 - paddle.w, paddle.x));

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  if (ball.x < ball.r || ball.x > 600 - ball.r) ball.vx *= -1;
  if (ball.y < ball.r) ball.vy *= -1;
  if (ball.y > 400) { ball.y = 120; ball.vy = 190; }

  if (game.collides(ball, paddle) && ball.vy > 0) {
    ball.vy *= -1;
    game.addScore(10);
    game.burstParticles(ball.x, ball.y, '#58cc02');
  }
});
`,
        },
      });
    }
  }

  console.log('Seeded GameDev Academy database successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
