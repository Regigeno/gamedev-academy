import type { LanguageMeta } from '../types';

export const LANGUAGES: LanguageMeta[] = [
  {
    id: 'python',
    name: 'Python',
    shortName: 'PY',
    category: 'core',
    tagline: 'Clean, readable game logic, loops, and 2D arcade physics.',
    engineInspiration: 'Pygame / Arcade 2D',
    accentColor: '#3776ab',
    badgeText: 'Beginner Friendly',
    monacoLanguage: 'python',
    sandboxStarterCode: `# Python 2D Arcade Sandbox
player = game.spawn_rect(280, 320, 44, 44, "#58cc02", "player")
coin = game.spawn_coin(440, 180)
speed = 240

def update(dt):
    if game.is_key_down("ArrowRight"):
        player.x += speed * dt
    if game.is_key_down("ArrowLeft"):
        player.x -= speed * dt
    if game.is_key_down("ArrowUp"):
        player.y -= speed * dt
    if game.is_key_down("ArrowDown"):
        player.y += speed * dt

    if game.collides(player, coin):
        game.add_score(10)
        game.burst_particles(coin.x, coin.y, "#ffc800")
        coin.x = 60 + ((coin.x + 170) % 480)
        coin.y = 60 + ((coin.y + 110) % 280)
`,
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    shortName: 'JS',
    category: 'core',
    tagline: 'Instant browser games, delta-time loops, vectors, and collisions.',
    engineInspiration: 'Phaser / Canvas 2D',
    accentColor: '#f7df1e',
    badgeText: 'Web Native',
    monacoLanguage: 'javascript',
    sandboxStarterCode: `// JavaScript 60fps 2D Sandbox
const hero = game.spawnRect({ x: 80, y: 180, w: 42, h: 42, color: '#1cb0f6', tag: 'player', label: 'Hero' });
const orb = game.spawnCircle({ x: 420, y: 180, r: 16, vx: -160, vy: 140, color: '#ffc800', tag: 'orb' });

game.onUpdate((dt) => {
  const speed = 260;
  if (game.isKeyDown('ArrowRight')) hero.x += speed * dt;
  if (game.isKeyDown('ArrowLeft')) hero.x -= speed * dt;
  if (game.isKeyDown('ArrowUp')) hero.y -= speed * dt;
  if (game.isKeyDown('ArrowDown')) hero.y += speed * dt;

  orb.x += orb.vx * dt;
  orb.y += orb.vy * dt;
  if (orb.x < orb.r || orb.x > 600 - orb.r) orb.vx *= -1;
  if (orb.y < orb.r || orb.y > 400 - orb.r) orb.vy *= -1;

  if (game.collides(hero, orb)) {
    game.addScore(15);
    game.burstParticles(orb.x, orb.y, '#58cc02');
    orb.x = 120 + Math.random() * 360;
    orb.y = 80 + Math.random() * 240;
  }
});
`,
  },
  {
    id: 'html5',
    name: 'HTML5',
    shortName: 'H5',
    category: 'core',
    tagline: 'Master the HTML5 <canvas> element, 2D rendering, and browser game loops.',
    engineInspiration: 'HTML5 Canvas API',
    accentColor: '#e34f26',
    badgeText: 'Canvas 2D',
    monacoLanguage: 'html',
    sandboxStarterCode: `<canvas id="gameCanvas" width="600" height="400"></canvas>
<script>
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Static retro arena backdrop
ctx.fillStyle = '#1e293b';
ctx.fillRect(40, 340, 520, 24);
ctx.fillStyle = '#ffc800';
ctx.fillText('HTML5 2D CANVAS ARENA', 185, 48);

const ship = game.spawnRect({ x: 280, y: 290, w: 40, h: 36, color: '#e34f26', tag: 'ship', label: 'Ship' });
const star = game.spawnCoin(300, 120);

game.onUpdate((dt) => {
  if (game.isKeyDown('ArrowLeft')) ship.x -= 280 * dt;
  if (game.isKeyDown('ArrowRight')) ship.x += 280 * dt;
  star.y += 140 * dt;
  if (star.y > 400) {
    star.y = 20;
    star.x = 60 + Math.random() * 480;
  }
  if (game.collides(ship, star)) {
    game.addScore(10);
    game.burstParticles(star.x, star.y, '#ffc800');
    star.y = 20;
    star.x = 60 + Math.random() * 480;
  }
});
</script>
`,
  },
  {
    id: 'csharp',
    name: 'C#',
    shortName: 'C#',
    category: 'core',
    tagline: 'Object-oriented game architecture, Vector2 physics, and Unity/MonoGame patterns.',
    engineInspiration: 'Unity / MonoGame 2D',
    accentColor: '#9b4f96',
    badgeText: 'Industry Standard',
    monacoLanguage: 'csharp',
    sandboxStarterCode: `// C# 2D Game Loop Sandbox
var player = game.SpawnRect(100, 260, 42, 42, "#ce82ff", "player");
var target = game.SpawnCoin(460, 260);
float speed = 250f;
float velocityY = 0f;
float gravity = 680f;

void Update(float dt) {
    if (Input.GetKey("ArrowRight")) player.x += speed * dt;
    if (Input.GetKey("ArrowLeft")) player.x -= speed * dt;
    if (Input.GetKey(" ") && player.y >= 310) {
        velocityY = -360f;
    }

    velocityY += gravity * dt;
    player.y += velocityY * dt;
    if (player.y > 310) {
        player.y = 310;
        velocityY = 0f;
    }

    if (game.Collides(player, target)) {
        game.AddScore(25);
        game.BurstParticles(target.x, target.y, "#ffc800");
        target.x = 80 + ((target.x + 190) % 440);
    }
}
`,
  },
  {
    id: 'lua',
    name: 'Lua',
    shortName: 'LUA',
    category: 'core',
    tagline: 'Fast, lightweight scripting with tables and LÖVE2D game callbacks.',
    engineInspiration: 'LÖVE2D / Pico-8',
    accentColor: '#2c6bed',
    badgeText: 'Indie Favorite',
    monacoLanguage: 'lua',
    sandboxStarterCode: `-- Lua (LÖVE2D-style) 2D Sandbox
local player = nil
local coin = nil
local speed = 240

function love.load()
  player = game.spawnRect(140, 180, 40, 40, "#1cb0f6", "player")
  coin = game.spawnCoin(440, 180)
  print("LÖVE2D Sandbox loaded!")
end

function love.update(dt)
  if love.keyboard.isDown("right") then
    player.x = player.x + speed * dt
  end
  if love.keyboard.isDown("left") then
    player.x = player.x - speed * dt
  end
  if love.keyboard.isDown("up") then
    player.y = player.y - speed * dt
  end
  if love.keyboard.isDown("down") then
    player.y = player.y + speed * dt
  end
  if game.collides(player, coin) then
    game.addScore(10)
    coin.x = 80 + ((coin.x + 150) % 440)
    coin.y = 80 + ((coin.y + 90) % 240)
  end
end
`,
  },
  {
    id: 'scratch',
    name: 'Scratch',
    shortName: 'SCR',
    category: 'specialized',
    tagline: 'Visual drag-and-drop coding blocks with a live 2D Sprite Stage.',
    engineInspiration: 'Scratch 2D Block Stage',
    accentColor: '#ffab19',
    badgeText: 'Visual 2D Blocks',
    monacoLanguage: 'plaintext',
    sandboxStarterCode: '// Visual Scratch Blocks Mode',
    sandboxStarterBlocks: [
      {
        id: 'flag-root',
        type: 'when_flag_clicked',
        category: 'events',
        label: 'when green flag clicked',
        children: [
          { id: 'b1', type: 'say', category: 'looks', label: 'say', params: { text: 'Catch the stars!' } },
          { id: 'b2', type: 'spawn_coin', category: 'variables', label: 'spawn star at', params: { x: 430, y: 180 } },
          {
            id: 'b3',
            type: 'forever',
            category: 'control',
            label: 'forever loop',
            children: [
              {
                id: 'b4',
                type: 'if_key_pressed',
                category: 'sensing',
                label: 'if key pressed',
                params: { key: 'ArrowRight' },
                children: [{ id: 'b5', type: 'change_x', category: 'motion', label: 'change x by', params: { dx: 4 } }],
              },
              {
                id: 'b6',
                type: 'if_key_pressed',
                category: 'sensing',
                label: 'if key pressed',
                params: { key: 'ArrowLeft' },
                children: [{ id: 'b7', type: 'change_x', category: 'motion', label: 'change x by', params: { dx: -4 } }],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'luau',
    name: 'Luau',
    shortName: 'LUAU',
    category: 'specialized',
    tagline: 'Typed Luau scripting inside a Roblox Studio-inspired 2D Explorer & Properties IDE.',
    engineInspiration: 'Roblox Studio 2D',
    accentColor: '#00a2ff',
    badgeText: '2D Studio IDE',
    monacoLanguage: 'lua',
    sandboxStarterCode: `-- Luau 2D Studio Sandbox
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")

local heroPart = Instance.new("Part")
heroPart.Name = "PlayerPart"
heroPart.Position = Vector2.new(100, 180)
heroPart.Size = Vector2.new(44, 44)
heroPart.Color = Color3.fromRGB(0, 162, 255)
heroPart.Parent = workspace

local coinPart = Instance.new("Coin")
coinPart.Name = "GoldCoin"
coinPart.Position = Vector2.new(440, 180)
coinPart.Parent = workspace

local speed: number = 220
print("Studio 2D Workspace ready!")

RunService.Heartbeat:Connect(function(dt: number)
  local pos = heroPart.Position
  if UserInputService:IsKeyDown("ArrowRight") then
    heroPart.Position = Vector2.new(pos.x + speed * dt, pos.y)
  end
  if UserInputService:IsKeyDown("ArrowLeft") then
    heroPart.Position = Vector2.new(pos.x - speed * dt, pos.y)
  end
  if game.collides(heroPart, coinPart) then
    game.addScore(15)
    coinPart.Position = Vector2.new(100 + ((coinPart.Position.x + 170) % 420), 180)
  end
end)
`,
  },
  {
    id: 'gdscript',
    name: 'GDScript',
    shortName: 'GD',
    category: 'specialized',
    tagline: 'Build 2D scenes with CharacterBody2D, Signals, and a Godot-style Scene Tree & Inspector.',
    engineInspiration: 'Godot 4 2D Engine',
    accentColor: '#478cbf',
    badgeText: 'Godot 2D IDE',
    monacoLanguage: 'python',
    sandboxStarterCode: `extends CharacterBody2D

@export var speed: float = 240.0

func _ready():
    print("Godot 2D Scene initialized!")
    spawn_coin(420, 160)
    spawn_coin(260, 290)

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
];

export const LANGUAGE_MAP = Object.fromEntries(LANGUAGES.map((l) => [l.id, l])) as Record<
  LanguageMeta['id'],
  LanguageMeta
>;
