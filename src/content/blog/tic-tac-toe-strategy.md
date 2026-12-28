---
title: "Tic Tac Toe Strategy: How to Never Lose (and Win More Often)"
description: "Tic tac toe strategy that guarantees you never lose: the best first move, how to answer every opening, how forks work and the traps that beat casual players."
pubDate: 2026-12-14
topic: games
tags: ["tic tac toe strategy", "how to win tic tac toe", "never lose tic tac toe", "noughts and crosses", "two player games"]
tldr: "To never lose at tic tac toe, follow a fixed priority each turn: win if you can, block if you must, create a fork, block your opponent's fork, take the center, take the opposite corner, take any corner, then take an edge. As X, open in a corner to give your opponent the most chances to go wrong. As O, answer a corner or edge opening with the center and a center opening with a corner. With perfect play by both sides, every game is a draw."
keyTakeaways:
  - "Tic tac toe is a draw with perfect play by both players."
  - "Use the priority list: win, block, fork, block fork, center, opposite corner, corner, edge."
  - "A corner opening sets the most traps for an inexperienced opponent."
  - "Against a corner opening, the only safe reply is the center."
  - "Against a center opening, reply in a corner; an edge reply can lose."
faq:
  - question: "What is the best first move in tic tac toe?"
    answer: "Every first move leads to a draw with perfect play, but a corner gives the opponent the most ways to make a mistake. The center is the safest and easiest to play well."
  - question: "Can you always win at tic tac toe?"
    answer: "No. If both players play perfectly, the game always ends in a draw. You can, however, guarantee you never lose and win whenever your opponent makes a mistake."
  - question: "How do you win tic tac toe going second?"
    answer: "Going second, you mainly aim not to lose: take the center against a corner or edge opening, take a corner against a center opening, and then block every threat. Wins come when the first player creates an opening for your fork."
  - question: "What is a fork in tic tac toe?"
    answer: "A fork is a move that creates two different lines of two at once. Your opponent can block only one, so you complete the other on your next turn."
  - question: "How many possible games of tic tac toe are there?"
    answer: "Counting every distinct sequence of moves until someone wins or the board fills, there are 255,168 possible games."
relatedGames: ["tic-tac-toe", "dots-and-boxes", "dots-and-boxes"]
---

To never lose at tic tac toe, play the same priority list every turn: win if you can, block if you have to, make a fork, stop your opponent's fork, then prefer center, corners and edges in that order. Perfect play from both sides always ends in a draw, but these rules guarantee you never lose and let you win every time your partner slips.

## Can you always win at tic tac toe?

No, but you can always avoid losing.

Tic tac toe is a solved game: with perfect play from both players, it ends in a draw. Because the 3x3 board is so small, every position can be worked out completely. Counting every possible sequence of moves until a win or a full board, there are 255,168 possible games, and none of them is a forced win from the opening.

That means your realistic goals are:

1. **Never lose,** by following the rules below.
2. **Win when your opponent makes a mistake,** by choosing openings that give them the most chances to make one.

## What is the move priority list for never losing?

Check these eight rules in order on every turn and play the first one that applies.

1. **Win**: If you have two in a line and the third square is empty, take it.
2. **Block**: If your opponent has two in a line, take the third square.
3. **Fork**: Make a move that creates two lines of two at once.
4. **Block a fork**: If your opponent can fork next turn, stop it. Often the best way is to create your own two in a row that forces them to respond, as long as their forced reply does not give them a fork.
5. **Center**: Take it if it is free.
6. **Opposite corner**: If your opponent is in a corner, take the one diagonally across.
7. **Empty corner**: Take any free corner.
8. **Empty edge**: Take a middle square on any side.

This list, or something close to it, is the standard way to describe perfect tic tac toe play. Following it as either player guarantees at least a draw.

## What is the best first move in tic tac toe?

Every opening draws with perfect play, but a corner gives your opponent the most ways to go wrong.

Here is how each first move plays out and what the second player must do to stay safe.

| X opens in | O's safe replies | O's losing replies | Why |
| --- | --- | --- | --- |
| Corner | Center only | Any edge or corner | Every other reply lets X build a fork |
| Center | Any corner | Any edge | An edge reply lets X set up a fork with corners |
| Edge | Center, either adjacent corner, or the opposite edge | The far corners or the neighboring edges | Fewer traps for X; it is the weakest opening |

The pattern is worth memorizing: a corner opening demands the center, a center opening demands a corner. If you go first against a newer player, open in a corner. Most people instinctively reply on an edge or in another corner, and both of those lose.

## How do you win tic tac toe as X with a corner opening?

Open in a corner, then use the opposite or adjacent corners to build a fork.

Label the squares like a phone keypad, 1 to 9, top left to bottom right. You are X and open on 1.

1. **If O plays an edge** (say 2), take the center 5. O must block on 9. Then take 7, which threatens both 4 and 3 through the diagonal. O can block only one.
2. **If O plays the opposite corner** (9), take another corner such as 7. O must block on 4. Now take 3, which creates threats on 2 and 5. That is a fork.
3. **If O plays an adjacent corner** (3), take 7 or 9. O must block, and your next corner usually creates a fork.
4. **If O plays the center** (5), the game should draw. Take the opposite corner 9 and wait. If O then plays a corner, block it and the block itself usually gives you a fork. If O plays an edge, block and a careful O holds the draw.

The general idea: corners belong to three lines each (a row, a column and a diagonal), so two or three corners together create forks easily.

## How do you never lose as O?

Answer the opening correctly, then block every threat and watch for the fork setup.

1. **X takes a corner: you take the center.** Then, if X takes the opposite corner, play an edge, not a corner. A corner here lets X fork.
2. **X takes the center: you take a corner.** Then block whatever X threatens; the game draws.
3. **X takes an edge: you take the center** (simplest), or a corner next to X's square.

The most common trap for O is the one in step 1. Position: X on 1, O on 5, X on 9. It feels natural to take a corner, but if O plays 3, X blocks on 7 and suddenly threatens both 4 and 8. Playing an edge like 2 forces X to block on 8, and the game draws.

## What is a fork, and how do you spot one?

A fork is a single move that creates two separate threats, and it is the only way to win against an opponent who always blocks.

You can spot a fork square by looking for an empty square that sits on two lines where you already have one piece each and the other squares are empty. Corners and the center are the usual fork squares because they sit on three or four lines.

| Square type | Lines through it | Fork potential |
| --- | --- | --- |
| Center | 4 (row, column, both diagonals) | Highest |
| Corner | 3 (row, column, one diagonal) | High |
| Edge | 2 (row and column) | Lowest |

To block a fork, either take the fork square yourself or make a two in a row that forces your opponent to block somewhere harmless.

## What does a perfectly played game look like?

Here is a short drawn game with both players following the priority list, using the keypad numbering from above.

1. **X plays 1**: A corner opening, setting traps.
2. **O plays 5**: The only safe reply to a corner.
3. **X plays 9**: The opposite corner, hoping O picks another corner.
4. **O plays 2**: An edge, which forces X to block instead of fork.
5. **X plays 8**: Blocking O's line through 2, 5 and 8, and creating a threat on 7.
6. **O plays 7**: Blocking, and now threatening 3 through the 3 to 5 7 diagonal.
7. **X plays 3**: Blocking, and now threatening 6 through the 3 to 6 9 column.
8. **O plays 6**: Blocking, and now threatening 4 through the middle row.
9. **X plays 4**: Blocking. The board is full and the game is a draw.

Notice that from move five onward, every move is a forced block that also creates a new threat. That chain of forced moves is what perfect tic tac toe usually looks like.

## How do you teach tic tac toe strategy to your partner?

Teach the priority list first, then the two opening rules, then play.

1. **Start with "win, then block"**: Most beginner losses come from missing one of these.
2. **Show a fork**: Set up the corner trap from this guide and let your partner fall into it once. It sticks.
3. **Teach the two replies**: Corner opening means center; center opening means corner.
4. **Swap roles**: Let them be X and try the corner opening on you.
5. **Move on together**: Once you both draw every game, switch to a bigger game so the learning continues.

## What are the most common tic tac toe mistakes?

Most losses come from three errors.

- **Answering a corner with anything other than the center.**
- **Taking a corner when you should take an edge** in the X 1, O 5, X 9 position described above.
- **Rushing to make two in a row** without checking whether your opponent has a threat first.

## How do you keep tic tac toe fun if every game is a draw?

Change the format, not the rules of good play.

Once you both know the priority list, regular tic tac toe will draw almost every time. That is a sign you have both learned it. To keep it interesting:

1. **Play speed rounds**: Three seconds per move. Mistakes appear fast.
2. **Alternate X**: Whoever goes first switches each game; keep a long running tally.
3. **Try Misère**: Whoever makes three in a row loses. Your instincts work against you.
4. **Play Ultimate Tic Tac Toe**: A 3x3 grid of tic tac toe boards, where your move decides which small board your partner plays next. Much deeper.
5. **Graduate to Four in a Row**: The same fork logic on a 7x6 board, with gravity. Our [Connect Four strategy guide](/blog/connect-four-strategy/) explains the bigger version.

## Where can you practice tic tac toe with your partner?

Play [Tic Tac Toe on PlayBae](/games/tic-tac-toe/) for free in the browser, either passing one phone back and forth or connecting two phones with a short private code. There is no signup, and moves go directly between your two browsers. When you are ready for more depth, try [Four in a Row](/games/dots-and-boxes/) or [Dots and Boxes](/games/dots-and-boxes/), or browse more [two player games on one phone](/blog/two-player-games-on-one-phone/).
