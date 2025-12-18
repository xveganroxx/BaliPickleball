# 🎮 Breakout Game

A classic Breakout-style game built with HTML5 Canvas and JavaScript, featuring powerups and multiple levels!

## Features

- **Classic Breakout Mechanics**: Paddle, ball, and brick-breaking gameplay
- **5 Powerup Types**:
  - 🟩 **Big Paddle**: Makes your paddle wider for easier hits
  - ⚫ **Multi Ball**: Splits the ball into 3 balls
  - 🐌 **Slow Ball**: Slows down the ball for better control
  - ❤️ **Extra Life**: Gives you an additional life
  - ⚡ **Fast Ball**: Speeds up the ball for a challenge
- **5 Unique Levels**: Each with different brick patterns and layouts
- **Score System**: Earn points for breaking bricks
- **Lives System**: Start with 3 lives, lose one when the ball falls

## How to Play

1. **Open the game**: Simply open `index.html` in your web browser
2. **Start**: Press `SPACE` to start the game
3. **Controls**:
   - `←` `→` Arrow keys or `A`/`D` keys to move the paddle
   - `SPACE` to pause/unpause
4. **Objective**: Break all the bricks to complete the level
5. **Powerups**: Collect falling powerups to gain special abilities
6. **Win**: Complete all 5 levels!

## Game Mechanics

- The ball bounces off walls, the paddle, and bricks
- Hit the paddle at different positions to control the ball's angle
- Powerups drop randomly when breaking bricks (20% chance)
- Each level has a unique brick layout
- Game over when you run out of lives

## Project Structure

```
├── index.html    # Main HTML structure
├── styles.css    # Game styling
├── game.js       # Core game logic
└── README.md     # This file
```

## Learning Points

This project demonstrates:
- HTML5 Canvas API for rendering
- Game loop with `requestAnimationFrame`
- Collision detection algorithms
- Object-oriented programming with classes
- Game state management
- Event handling for keyboard input
- Powerup system with timers
- Level generation and progression

Enjoy playing! 🎉

