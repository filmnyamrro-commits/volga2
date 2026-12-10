import {
  GradeLevel,
  HARD_QUESTION_SECONDS,
  IMPOSSIBLE_QUESTION_SECONDS,
  MathQuestion,
  MEDIUM_QUESTION_SECONDS,
  QuestionDifficulty,
  QuestionLevel,
  QuestionVisual,
  STANDARD_QUESTION_SECONDS,
} from '../types/game';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function simplifyFraction(n: number, d: number): [number, number] {
  const g = gcd(n, d);
  return [n / g, d / g];
}

function formatFraction(n: number, d: number): string {
  const [sn, sd] = simplifyFraction(n, d);
  if (sd === 1) return `${sn}`;
  return `${sn}/${sd}`;
}

function buildOptions(
  correct: string,
  candidateDistractors: string[],
  fallbackGenerator: () => string
): { options: string[]; correctIndex: number } {
  const unique = new Set<string>([correct]);
  for (const d of candidateDistractors) {
    if (unique.size >= 4) break;
    if (d && d !== correct) unique.add(d);
  }
  let guard = 0;
  while (unique.size < 4 && guard < 60) {
    guard += 1;
    const f = fallbackGenerator();
    if (f && f !== correct) unique.add(f);
  }
  const arr = Array.from(unique);
  // Fisher-Yates shuffle
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return {
    options: arr,
    correctIndex: arr.indexOf(correct),
  };
}

function numericOptions(correctNum: number, allowNegative = false, step = 1): {
  options: string[];
  correctIndex: number;
} {
  const correct = String(correctNum);
  const candidates = [
    correctNum + step,
    correctNum - step,
    correctNum + step * 2,
    correctNum - step * 2,
    correctNum + 10,
    correctNum - 10,
    correctNum + 1,
    correctNum - 1,
  ]
    .filter((v) => (allowNegative ? true : v >= 0))
    .map((v) => String(v));

  return buildOptions(correct, candidates, () => {
    const delta = pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 8, 10, 12]);
    const val = correctNum + delta;
    return String(allowNegative ? val : Math.max(0, val));
  });
}

function makeQuestion(
  grade: GradeLevel,
  topic: string,
  fingerprint: string,
  prompt: string,
  correctAnswer: string,
  optionsData: { options: string[]; correctIndex: number },
  explanation: string,
  visual?: QuestionVisual,
  difficulty: QuestionDifficulty = 'easy'
): MathQuestion {
  const timeLimitSeconds =
    difficulty === 'impossible'
      ? IMPOSSIBLE_QUESTION_SECONDS
      : difficulty === 'hard'
        ? HARD_QUESTION_SECONDS
        : difficulty === 'medium'
          ? MEDIUM_QUESTION_SECONDS
          : STANDARD_QUESTION_SECONDS;
  return {
    id: `${grade}-${difficulty}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    fingerprint,
    grade,
    topic,
    difficulty,
    timeLimitSeconds,
    prompt,
    options: optionsData.options,
    correctIndex: optionsData.correctIndex,
    correctAnswer,
    explanation,
    visual,
  };
}

// ============================================================================
// GRADE 1
// ============================================================================
function generateGrade1(difficulty: QuestionDifficulty): MathQuestion {
  if (difficulty === 'easy') {
    const kind = randInt(1, 3);
    if (kind === 1) {
      const a = randInt(1, 9);
      const b = randInt(1, 6);
      const sum = a + b;
      return makeQuestion(
        1,
        'Addition',
        `g1-e-add-${a}-${b}`,
        `What is ${a} + ${b}?`,
        String(sum),
        numericOptions(sum),
        `Start at ${a} and count forward ${b} more to get ${sum}.`,
        undefined,
        'easy'
      );
    }
    if (kind === 2) {
      const a = randInt(4, 12);
      const b = randInt(1, Math.min(a - 1, 5));
      const ans = a - b;
      return makeQuestion(
        1,
        'Subtraction',
        `g1-e-sub-${a}-${b}`,
        `What is ${a} - ${b}?`,
        String(ans),
        numericOptions(ans),
        `Start at ${a} and take away ${b}. You land on ${ans}.`,
        undefined,
        'easy'
      );
    }
    const shapes: Array<{
      shape: 'triangle' | 'square' | 'rectangle' | 'circle';
      name: string;
      sides: number;
      color: string;
    }> = [
      { shape: 'triangle', name: 'Triangle', sides: 3, color: '#38BDF8' },
      { shape: 'square', name: 'Square', sides: 4, color: '#F59E0B' },
      { shape: 'rectangle', name: 'Rectangle', sides: 4, color: '#10B981' },
      { shape: 'circle', name: 'Circle', sides: 0, color: '#FB7185' },
    ];
    const chosen = pick(shapes);
    return makeQuestion(
      1,
      'Basic Shapes',
      `g1-e-shape-${chosen.shape}`,
      `What is the name of this shape?`,
      chosen.name,
      buildOptions(
        chosen.name,
        shapes.filter((s) => s.name !== chosen.name).map((s) => s.name),
        () => pick(shapes).name
      ),
      `This shape is a ${chosen.name}—it has ${
        chosen.sides === 0 ? '0 straight sides and is round' : `${chosen.sides} straight sides`
      }.`,
      { type: 'shape', shape: chosen.shape, color: chosen.color },
      'easy'
    );
  }

  if (difficulty === 'medium') {
    const kind = randInt(1, 3);
    if (kind === 1) {
      if (Math.random() < 0.5) {
        const tens = randInt(2, 9);
        const ones = randInt(1, 9);
        const num = tens * 10 + ones;
        return makeQuestion(
          1,
          'Numbers up to 100',
          `g1-m-place-${tens}-${ones}`,
          `Which number has ${tens} tens and ${ones} ones?`,
          String(num),
          buildOptions(
            String(num),
            [String(ones * 10 + tens), String(tens + ones), String(num + 10), String(num - 10)],
            () => String(randInt(11, 99))
          ),
          `${tens} tens equals ${tens * 10}, plus ${ones} ones makes ${num}.`,
          undefined,
          'medium'
        );
      }
      const a = randInt(15, 95);
      const b = a + pick([-12, -5, 5, 12]);
      const clampedB = Math.max(10, Math.min(99, b === a ? a + 3 : b));
      const symbol = a > clampedB ? '>' : '<';
      return makeQuestion(
        1,
        'Comparing Numbers',
        `g1-m-cmp-${a}-${clampedB}`,
        `Which symbol makes this true: ${a}  ___  ${clampedB}?`,
        symbol,
        buildOptions(symbol, ['>', '<', '=', '+'], () => pick(['>', '<', '='])),
        `${a} is ${a > clampedB ? 'greater than' : 'less than'} ${clampedB}, so ${a} ${symbol} ${clampedB}.`,
        undefined,
        'medium'
      );
    }
    if (kind === 2) {
      const step = pick([2, 5, 10]);
      const start = step * randInt(1, 5);
      const seq = [start, start + step, start + step * 2, start + step * 3];
      const ans = start + step * 4;
      return makeQuestion(
        1,
        'Skip Counting',
        `g1-m-skip-${step}-${start}`,
        `Count by ${step}s to find the next number: ${seq.join(', ')}, ___`,
        String(ans),
        numericOptions(ans, false, step),
        `Each number goes up by ${step}. ${seq[3]} + ${step} = ${ans}.`,
        undefined,
        'medium'
      );
    }
    const items = pick([
      ['Star', 'Moon'],
      ['Sun', 'Planet'],
      ['Rocket', 'Comet'],
    ]);
    const seq = [items[0], items[1], items[0], items[1], items[0]];
    const ans = items[1];
    return makeQuestion(
      1,
      'Simple Patterns',
      `g1-m-pat-${items[0]}`,
      `What comes next in the pattern? ${seq.join(' · ')} · ___`,
      ans,
      buildOptions(ans, [items[0], 'Asteroid', 'Galaxy'], () =>
        pick(['Star', 'Moon', 'Sun', 'Planet', 'Rocket', 'Comet'])
      ),
      `The pattern repeats ${items[0]}, ${items[1]}. After ${items[0]} comes ${ans}!`,
      undefined,
      'medium'
    );
  }

  if (difficulty === 'hard') {
    const kind = randInt(1, 3);
    if (kind === 1) {
      const a = randInt(14, 48);
      const b = randInt(11, 29);
      const sum = a + b;
      return makeQuestion(
        1,
        '2-Digit Addition',
        `g1-h-add-${a}-${b}`,
        `A rover collected ${a} blue crystals and ${b} red crystals. How many crystals did it collect in all?`,
        String(sum),
        numericOptions(sum, false, 2),
        `Add tens and ones: ${a} + ${b} = ${sum} crystals.`,
        undefined,
        'hard'
      );
    }
    if (kind === 2) {
      const a = randInt(6, 14);
      const missing = randInt(4, 9);
      const total = a + missing;
      return makeQuestion(
        1,
        'Missing Number',
        `g1-h-miss-${a}-${total}`,
        `Find the missing number: ${a} + ___ = ${total}`,
        String(missing),
        numericOptions(missing, false, 1),
        `Think: ${total} - ${a} = ${missing}. Check: ${a} + ${missing} = ${total}.`,
        undefined,
        'hard'
      );
    }
    const start = randInt(10, 35);
    const add = pick([3, 4, 6]);
    const n1 = start;
    const n2 = start + add;
    const n3 = start + add * 2;
    const n4 = start + add * 3;
    return makeQuestion(
      1,
      'Number Patterns',
      `g1-h-pat-${start}-${add}`,
      `What number fills the blank? ${n1}, ${n2}, ___, ${n4}`,
      String(n3),
      numericOptions(n3, false, add),
      `The pattern adds ${add} each time. ${n2} + ${add} = ${n3}.`,
      undefined,
      'hard'
    );
  }

  // IMPOSSIBLE (Grade 1 Boss Challenge)
  const kind = randInt(1, 3);
  if (kind === 1) {
    const start = randInt(12, 22);
    const gained = randInt(7, 14);
    const used = randInt(4, 9);
    const ans = start + gained - used;
    return makeQuestion(
      1,
      'Two-Step Rocket Puzzle',
      `g1-imp-step-${start}-${gained}-${used}`,
      `A rocket starts with ${start} fuel cells, picks up ${gained} more, and uses ${used} during liftoff. How many fuel cells are left?`,
      String(ans),
      numericOptions(ans, false, 2),
      `First add ${start} + ${gained} = ${start + gained}, then subtract ${used}: ${start + gained} - ${used} = ${ans}.`,
      undefined,
      'impossible'
    );
  }
  if (kind === 2) {
    const luna = randInt(14, 24);
    const fewer = randInt(4, 8);
    const leo = luna - fewer;
    const total = luna + leo;
    return makeQuestion(
      1,
      'Brain Teaser',
      `g1-imp-cmp-${luna}-${fewer}`,
      `Luna counted ${luna} stars. Leo counted ${fewer} fewer stars than Luna. How many stars did they count TOGETHER?`,
      String(total),
      numericOptions(total, false, 2),
      `First find Leo's stars: ${luna} - ${fewer} = ${leo}. Then add both together: ${luna} + ${leo} = ${total}.`,
      undefined,
      'impossible'
    );
  }
  const a = randInt(6, 12);
  const b = randInt(5, 11);
  const c = randInt(4, 9);
  const sum = a + b + c;
  return makeQuestion(
    1,
    'Triple Sum Challenge',
    `g1-imp-3sum-${a}-${b}-${c}`,
    `Add all three star clusters together: ${a} + ${b} + ${c} = ?`,
    String(sum),
    numericOptions(sum, false, 2),
    `Add ${a} + ${b} = ${a + b}, then add ${c}: ${a + b} + ${c} = ${sum}.`,
    undefined,
    'impossible'
  );
}

// ============================================================================
// GRADE 2
// ============================================================================
function generateGrade2(difficulty: QuestionDifficulty): MathQuestion {
  if (difficulty === 'easy') {
    const kind = randInt(1, 3);
    if (kind === 1) {
      const a = randInt(20, 60);
      const b = pick([5, 10, 15, 20]);
      const ans = a - b;
      return makeQuestion(
        2,
        'Subtraction',
        `g2-e-sub-${a}-${b}`,
        `What is ${a} - ${b}?`,
        String(ans),
        numericOptions(ans, false, 5),
        `Subtract ${b} from ${a} to get ${ans}.`,
        undefined,
        'easy'
      );
    }
    if (kind === 2) {
      const groups = randInt(2, 4);
      const perGroup = pick([2, 5, 10]);
      const ans = groups * perGroup;
      return makeQuestion(
        2,
        'Basic Multiplication',
        `g2-e-mul-${groups}-${perGroup}`,
        `There are ${groups} star clusters with ${perGroup} bright stars in each. How many stars are there in all?`,
        String(ans),
        numericOptions(ans, false, perGroup),
        `${groups} groups of ${perGroup} is ${groups} × ${perGroup} = ${ans} stars.`,
        { type: 'star_groups', groups, perGroup },
        'easy'
      );
    }
    const divisor = pick([2, 3, 4]);
    const quotient = randInt(2, 5);
    const total = divisor * quotient;
    return makeQuestion(
      2,
      'Basic Division',
      `g2-e-div-${total}-${divisor}`,
      `${total} moon rocks are shared equally among ${divisor} astronauts. How many moon rocks does each astronaut get?`,
      String(quotient),
      numericOptions(quotient, false, 1),
      `Divide ${total} by ${divisor}: since ${divisor} × ${quotient} = ${total}, each astronaut gets ${quotient}.`,
      undefined,
      'easy'
    );
  }

  if (difficulty === 'medium') {
    const kind = randInt(1, 3);
    if (kind === 1) {
      const tens1 = randInt(2, 5);
      const ones1 = randInt(1, 4);
      const tens2 = randInt(1, 3);
      const ones2 = randInt(1, 4);
      const a = tens1 * 10 + ones1;
      const b = tens2 * 10 + ones2;
      const sum = a + b;
      return makeQuestion(
        2,
        'Addition',
        `g2-m-add-${a}-${b}`,
        `A space probe traveled ${a} km in the morning and ${b} km in the afternoon. How many km did it travel in total?`,
        String(sum),
        numericOptions(sum, false, 5),
        `Add ${a} + ${b} = ${sum} km.`,
        undefined,
        'medium'
      );
    }
    if (kind === 2) {
      const step = pick([3, 4, 5, 10]);
      const s = randInt(15, 55);
      const seq = [s, s + step, s + step * 2, s + step * 3];
      const ans = s + step * 4;
      return makeQuestion(
        2,
        'Number Patterns',
        `g2-m-pat-${s}-${step}`,
        `Find the next number in the sequence: ${seq.join(', ')}, ___`,
        String(ans),
        numericOptions(ans, false, step),
        `The rule is +${step}. Adding ${step} to ${seq[3]} gives ${ans}.`,
        undefined,
        'medium'
      );
    }
    const meters = randInt(2, 9);
    const cm = meters * 100;
    return makeQuestion(
      2,
      'Measurement',
      `g2-m-meas-${meters}`,
      `Remember: 1 meter = 100 centimeters. How many centimeters are in ${meters} meters?`,
      `${cm} cm`,
      buildOptions(
        `${cm} cm`,
        [`${meters * 10} cm`, `${meters + 100} cm`, `${cm + 100} cm`],
        () => `${randInt(1, 12) * 100} cm`
      ),
      `Since 1 meter = 100 cm, multiply ${meters} × 100 = ${cm} cm.`,
      undefined,
      'medium'
    );
  }

  if (difficulty === 'hard') {
    const kind = randInt(1, 3);
    if (kind === 1) {
      const tens1 = randInt(2, 6);
      const ones1 = randInt(6, 9);
      const tens2 = randInt(1, 3);
      const ones2 = randInt(5, 9);
      const a = tens1 * 10 + ones1;
      const b = tens2 * 10 + ones2;
      const sum = a + b;
      return makeQuestion(
        2,
        'Addition with Regrouping',
        `g2-h-add-${a}-${b}`,
        `A space probe traveled ${a} km in the morning and ${b} km in the afternoon. How many km did it travel in total?`,
        String(sum),
        numericOptions(sum, false, 5),
        `Add ones (${ones1} + ${ones2} = ${ones1 + ones2}) and carry 1 ten: ${a} + ${b} = ${sum} km.`,
        undefined,
        'hard'
      );
    }
    if (kind === 2) {
      const a = randInt(28, 65);
      const b = randInt(12, a - 7);
      const diff = a - b;
      return makeQuestion(
        2,
        'Measurement',
        `g2-h-len-${a}-${b}`,
        `Rover A is ${a} cm long and Rover B is ${b} cm long. How many centimeters longer is Rover A?`,
        `${diff} cm`,
        buildOptions(
          `${diff} cm`,
          [`${a + b} cm`, `${diff + 5} cm`, `${Math.max(1, diff - 4)} cm`],
          () => `${randInt(5, 50)} cm`
        ),
        `Subtract to compare lengths: ${a} cm - ${b} cm = ${diff} cm.`,
        undefined,
        'hard'
      );
    }
    const groups = randInt(3, 5);
    const perGroup = pick([3, 4, 5]);
    const extra = randInt(3, 9);
    const ans = groups * perGroup + extra;
    return makeQuestion(
      2,
      'Multiply & Add',
      `g2-h-ma-${groups}-${perGroup}-${extra}`,
      `There are ${groups} pods with ${perGroup} astronauts each, plus ${extra} astronauts at the launch pad. How many astronauts are there in all?`,
      String(ans),
      numericOptions(ans, false, 2),
      `Multiply ${groups} × ${perGroup} = ${groups * perGroup}, then add ${extra}: ${groups * perGroup} + ${extra} = ${ans}.`,
      undefined,
      'hard'
    );
  }

  // IMPOSSIBLE (Grade 2 Boss Challenge)
  const kind = randInt(1, 3);
  if (kind === 1) {
    const pods = randInt(3, 5);
    const perPod = randInt(5, 8);
    const given = randInt(4, 11);
    const ans = pods * perPod - given;
    return makeQuestion(
      2,
      'Space Cargo Challenge',
      `g2-imp-cargo-${pods}-${perPod}-${given}`,
      `${pods} star pods carry ${perPod} moon rocks each. After giving ${given} moon rocks to the space station, how many remain?`,
      String(ans),
      numericOptions(ans, false, 3),
      `First multiply ${pods} × ${perPod} = ${pods * perPod} rocks, then subtract ${given}: ${pods * perPod} - ${given} = ${ans}.`,
      undefined,
      'impossible'
    );
  }
  if (kind === 2) {
    const day1 = randInt(28, 44);
    const day2 = randInt(21, 39);
    const remaining = 100 - (day1 + day2);
    return makeQuestion(
      2,
      'Mission to 100',
      `g2-imp-100-${day1}-${day2}`,
      `A rover needs 100 km to reach a crater. It drives ${day1} km on Day 1 and ${day2} km on Day 2. How many km are left?`,
      `${remaining} km`,
      buildOptions(
        `${remaining} km`,
        [`${day1 + day2} km`, `${remaining + 10} km`, `${Math.max(2, remaining - 6)} km`],
        () => `${randInt(10, 60)} km`
      ),
      `First add ${day1} + ${day2} = ${day1 + day2} km driven. Then subtract from 100: 100 - ${day1 + day2} = ${remaining} km.`,
      undefined,
      'impossible'
    );
  }
  const divisor = pick([3, 4, 5]);
  const each = randInt(4, 8);
  const total = divisor * each;
  const bag1 = randInt(6, total - 6);
  const bag2 = total - bag1;
  return makeQuestion(
    2,
    'Combine & Share',
    `g2-imp-share-${bag1}-${bag2}-${divisor}`,
    `One box has ${bag1} star badges and another has ${bag2}. If ${divisor} astronauts share all the badges equally, how many does each get?`,
    String(each),
    numericOptions(each, false, 1),
    `First combine ${bag1} + ${bag2} = ${total} badges, then divide equally: ${total} ÷ ${divisor} = ${each} each.`,
    undefined,
    'impossible'
  );
}

// ============================================================================
// GRADE 3
// ============================================================================
function generateGrade3(difficulty: QuestionDifficulty): MathQuestion {
  if (difficulty === 'easy') {
    const kind = randInt(1, 3);
    if (kind === 1) {
      const a = pick([2, 3, 4, 5]);
      const b = randInt(2, 6);
      const prod = a * b;
      return makeQuestion(
        3,
        'Multiplication',
        `g3-e-mul-${a}-${b}`,
        `What is ${a} × ${b}?`,
        String(prod),
        numericOptions(prod, false, a),
        `${a} groups of ${b} equals ${prod}.`,
        undefined,
        'easy'
      );
    }
    if (kind === 2) {
      const denom = pick([2, 3, 4]);
      const numer = randInt(1, denom - 1);
      const ans = `${numer}/${denom}`;
      return makeQuestion(
        3,
        'Fractions',
        `g3-e-frac-${numer}-${denom}`,
        `What fraction of this fuel bar is shaded?`,
        ans,
        buildOptions(
          ans,
          [`${denom - numer}/${denom}`, `${numer}/${denom + 1}`, `${denom}/${numer}`],
          () => `${randInt(1, 3)}/${pick([2, 3, 4])}`
        ),
        `${numer} out of ${denom} equal parts are shaded, which is ${ans}.`,
        { type: 'fraction_bar', numerator: numer, denominator: denom, accentColor: '#38BDF8' },
        'easy'
      );
    }
    const hours = randInt(1, 11);
    const minutes = pick([0, 30]);
    const minStr = minutes === 0 ? '00' : '30';
    const ans = `${hours}:${minStr}`;
    return makeQuestion(
      3,
      'Reading Time',
      `g3-e-time-${hours}-${minutes}`,
      `What time is shown on this spacecraft clock?`,
      ans,
      buildOptions(
        ans,
        [
          `${hours}:${minutes === 30 ? '00' : '30'}`,
          `${hours === 12 ? 1 : hours + 1}:${minStr}`,
          `${hours}:15`,
        ],
        () => `${randInt(1, 12)}:${pick(['00', '30'])}`
      ),
      `The hour hand points to ${hours} and the minute hand points to ${minutes} minutes, so the time is ${ans}.`,
      { type: 'clock', hours, minutes },
      'easy'
    );
  }

  if (difficulty === 'medium') {
    const kind = randInt(1, 3);
    if (kind === 1) {
      const a = pick([6, 7, 8, 9]);
      const b = randInt(4, 9);
      const prod = a * b;
      if (Math.random() < 0.5) {
        return makeQuestion(
          3,
          'Multiplication',
          `g3-m-mul-${a}-${b}`,
          `What is ${a} × ${b}?`,
          String(prod),
          numericOptions(prod, false, a),
          `${a} groups of ${b} equals ${prod}.`,
          undefined,
          'medium'
        );
      }
      return makeQuestion(
        3,
        'Division',
        `g3-m-div-${prod}-${a}`,
        `What is ${prod} ÷ ${a}?`,
        String(b),
        numericOptions(b, false, 1),
        `Think: ${a} × ? = ${prod}. Since ${a} × ${b} = ${prod}, the answer is ${b}.`,
        undefined,
        'medium'
      );
    }
    if (kind === 2) {
      const denom = pick([4, 6]);
      const numer = randInt(1, denom - 1);
      const ans = `${numer}/${denom}`;
      return makeQuestion(
        3,
        'Fractions',
        `g3-m-frac-${numer}-${denom}`,
        `What fraction of this fuel bar is shaded?`,
        ans,
        buildOptions(
          ans,
          [
            `${denom - numer}/${denom}`,
            `${numer}/${denom + 1}`,
            `${denom}/${numer}`,
            `${Math.min(denom, numer + 1)}/${denom}`,
          ],
          () => `${randInt(1, 5)}/${pick([4, 6])}`
        ),
        `${numer} out of ${denom} equal parts are shaded, which is ${ans}.`,
        { type: 'fraction_bar', numerator: numer, denominator: denom, accentColor: '#38BDF8' },
        'medium'
      );
    }
    const th = randInt(1, 8);
    const digits = [th];
    const pickUniqueDigit = (min: number) => {
      let d = randInt(min, 9);
      while (digits.includes(d)) d = (d + 1) % 10;
      digits.push(d);
      return d;
    };
    const h2 = pickUniqueDigit(0);
    const t2 = pickUniqueDigit(0);
    const o2 = pickUniqueDigit(0);
    const numStr = `${th}${h2}${t2}${o2}`;
    const placeChoice = pick([
      { digit: th, place: 'thousands', val: th * 1000 },
      { digit: h2, place: 'hundreds', val: h2 * 100 },
      { digit: t2, place: 'tens', val: t2 * 10 },
    ]);
    return makeQuestion(
      3,
      'Place Value',
      `g3-m-pv-${numStr}-${placeChoice.place}`,
      `In the number ${Number(numStr).toLocaleString()}, what is the value of the digit ${placeChoice.digit}?`,
      String(placeChoice.val),
      buildOptions(
        String(placeChoice.val),
        [
          String(placeChoice.digit),
          String(placeChoice.digit * 10),
          String(placeChoice.digit * 100),
          String(placeChoice.digit * 1000),
        ],
        () => String(placeChoice.digit * pick([1, 10, 100, 1000]))
      ),
      `The digit ${placeChoice.digit} is in the ${placeChoice.place} place, so its value is ${placeChoice.val}.`,
      undefined,
      'medium'
    );
  }

  if (difficulty === 'hard') {
    const kind = randInt(1, 3);
    if (kind === 1) {
      const hours = randInt(2, 6);
      const mins = hours * 60;
      return makeQuestion(
        3,
        'Telling Time',
        `g3-h-mins-${hours}`,
        `There are 60 minutes in 1 hour. How many minutes are in ${hours} hours?`,
        `${mins} min`,
        buildOptions(
          `${mins} min`,
          [`${mins + 60} min`, `${mins - 60} min`, `${hours * 100} min`],
          () => `${randInt(2, 8) * 60} min`
        ),
        `Multiply ${hours} hours × 60 minutes = ${mins} minutes.`,
        undefined,
        'hard'
      );
    }
    if (kind === 2) {
      const w = randInt(4, 11);
      const h = randInt(3, 8);
      const perim = 2 * (w + h);
      return makeQuestion(
        3,
        'Perimeter',
        `g3-h-perim-${w}-${h}`,
        `Find the perimeter of this solar panel rectangle.`,
        `${perim} m`,
        buildOptions(
          `${perim} m`,
          [`${w + h} m`, `${w * h} m`, `${perim + 4} m`],
          () => `${randInt(12, 42)} m`
        ),
        `Perimeter is the distance all the way around: ${w} + ${h} + ${w} + ${h} = ${perim} m.`,
        { type: 'rectangle_dimensions', width: w, height: h, unit: 'm', highlight: 'perimeter' },
        'hard'
      );
    }
    const startHour = randInt(1, 10);
    const ansHour = startHour + 1;
    return makeQuestion(
      3,
      'Elapsed Time',
      `g3-h-elapsed-${startHour}`,
      `A shuttle launches at ${startHour}:15 and flies for 45 minutes. What time does it land?`,
      `${ansHour}:00`,
      buildOptions(
        `${ansHour}:00`,
        [`${startHour}:45`, `${ansHour}:15`, `${startHour}:55`],
        () => `${randInt(2, 12)}:${pick(['00', '15', '30', '45'])}`
      ),
      `15 minutes + 45 minutes = 60 minutes (1 full hour), so ${startHour}:15 + 45 min = ${ansHour}:00.`,
      undefined,
      'hard'
    );
  }

  // IMPOSSIBLE (Grade 3 Boss Challenge)
  const kind = randInt(1, 3);
  if (kind === 1) {
    const w = randInt(6, 11);
    const h = randInt(3, 7);
    const perim = 2 * (w + h);
    const twice = perim * 2;
    return makeQuestion(
      3,
      'Double Perimeter Challenge',
      `g3-imp-perim2-${w}-${h}`,
      `An astronaut walks around a ${w} m by ${h} m rectangular deck TWO full times. How many meters does the astronaut walk in total?`,
      `${twice} m`,
      buildOptions(
        `${twice} m`,
        [`${perim} m`, `${w * h} m`, `${twice + 8} m`],
        () => `${randInt(20, 80)} m`
      ),
      `One lap (perimeter) is 2 × (${w} + ${h}) = ${perim} m. Two laps = ${perim} × 2 = ${twice} m.`,
      { type: 'rectangle_dimensions', width: w, height: h, unit: 'm', highlight: 'perimeter' },
      'impossible'
    );
  }
  if (kind === 2) {
    const hours = randInt(3, 6);
    const extraMins = pick([15, 25, 35, 45]);
    const totalMins = hours * 60 + extraMins;
    return makeQuestion(
      3,
      'Time Conversion Master',
      `g3-imp-time-${hours}-${extraMins}`,
      `A spacewalk lasted ${hours} hours and ${extraMins} minutes. How many TOTAL minutes did it last?`,
      `${totalMins} min`,
      buildOptions(
        `${totalMins} min`,
        [`${hours * 60} min`, `${totalMins + 60} min`, `${hours * 100 + extraMins} min`],
        () => `${randInt(180, 420)} min`
      ),
      `${hours} hours × 60 = ${hours * 60} minutes. Add ${extraMins} minutes: ${hours * 60} + ${extraMins} = ${totalMins} min.`,
      undefined,
      'impossible'
    );
  }
  const side = randInt(5, 11);
  const perim = side * 4;
  const threeSides = side * 3;
  return makeQuestion(
    3,
    'Geometry Deduction',
    `g3-imp-sq-${side}`,
    `A square solar panel has a total perimeter of ${perim} m. What is the combined length of 3 of its sides?`,
    `${threeSides} m`,
    buildOptions(
      `${threeSides} m`,
      [`${side} m`, `${perim} m`, `${side * 2} m`],
      () => `${randInt(10, 40)} m`
    ),
    `Since a square has 4 equal sides, 1 side = ${perim} ÷ 4 = ${side} m. Then 3 sides = ${side} × 3 = ${threeSides} m.`,
    { type: 'shape', shape: 'square', color: '#F59E0B' },
    'impossible'
  );
}

// ============================================================================
// GRADE 4
// ============================================================================
function generateGrade4(difficulty: QuestionDifficulty): MathQuestion {
  if (difficulty === 'easy') {
    const kind = randInt(1, 3);
    if (kind === 1) {
      const baseNum = pick([1, 2]);
      const baseDen = pick([2, 3, 4]);
      const mult = pick([2, 3]);
      const eqNum = baseNum * mult;
      const eqDen = baseDen * mult;
      const ans = `${eqNum}/${eqDen}`;
      return makeQuestion(
        4,
        'Equivalent Fractions',
        `g4-e-feq-${baseNum}-${baseDen}-${mult}`,
        `Which fraction is equivalent to ${baseNum}/${baseDen}?`,
        ans,
        buildOptions(
          ans,
          [
            `${eqNum + 1}/${eqDen}`,
            `${baseNum + mult}/${baseDen + mult}`,
            `${eqNum}/${eqDen + 2}`,
          ],
          () => `${randInt(2, 9)}/${randInt(4, 12)}`
        ),
        `Multiply both numerator and denominator of ${baseNum}/${baseDen} by ${mult}: (${baseNum}×${mult})/(${baseDen}×${mult}) = ${ans}.`,
        undefined,
        'easy'
      );
    }
    if (kind === 2) {
      const anglePick = pick([
        { deg: 45, type: 'Acute angle' },
        { deg: 90, type: 'Right angle' },
        { deg: 130, type: 'Obtuse angle' },
      ]);
      return makeQuestion(
        4,
        'Geometry Angles',
        `g4-e-angle-${anglePick.deg}`,
        `An angle measures ${anglePick.deg}°. What kind of angle is this?`,
        anglePick.type,
        buildOptions(
          anglePick.type,
          ['Acute angle', 'Right angle', 'Obtuse angle', 'Straight angle'],
          () => 'Reflex angle'
        ),
        `Angles less than 90° are acute, exactly 90° are right, and between 90° and 180° are obtuse.`,
        { type: 'angle', degrees: anglePick.deg, label: `${anglePick.deg}°` },
        'easy'
      );
    }
    const w = randInt(3, 7);
    const h = randInt(2, 5);
    const area = w * h;
    return makeQuestion(
      4,
      'Area & Geometry',
      `g4-e-area-${w}-${h}`,
      `Calculate the area of this spacecraft cargo bay.`,
      `${area} sq m`,
      buildOptions(
        `${area} sq m`,
        [`${2 * (w + h)} sq m`, `${w + h} sq m`, `${area + w} sq m`],
        () => `${randInt(8, 45)} sq m`
      ),
      `Area of a rectangle = length × width = ${w} × ${h} = ${area} square meters.`,
      { type: 'rectangle_dimensions', width: w, height: h, unit: 'm', highlight: 'area' },
      'easy'
    );
  }

  if (difficulty === 'medium') {
    const kind = randInt(1, 3);
    if (kind === 1) {
      const target = pick([16, 18, 20, 24, 30, 36]);
      const factors: number[] = [];
      for (let i = 2; i < target; i++) {
        if (target % i === 0) factors.push(i);
      }
      const correctFactor = pick(factors);
      const nonFactors = [5, 7, 11, 13, 17, 19].filter((n) => target % n !== 0);
      return makeQuestion(
        4,
        'Factors & Multiples',
        `g4-m-fac-${target}-${correctFactor}`,
        `Which of these numbers is a factor of ${target}?`,
        String(correctFactor),
        buildOptions(
          String(correctFactor),
          nonFactors.slice(0, 4).map(String),
          () => String(randInt(5, 19))
        ),
        `${correctFactor} divides evenly into ${target} (${target} ÷ ${correctFactor} = ${target / correctFactor}).`,
        undefined,
        'medium'
      );
    }
    if (kind === 2) {
      const tenths1 = randInt(6, 9);
      const tenths2 = randInt(5, 8);
      const a = Number((randInt(1, 4) + tenths1 / 10).toFixed(1));
      const b = Number((randInt(1, 4) + tenths2 / 10).toFixed(1));
      const sum = Number((a + b).toFixed(1));
      return makeQuestion(
        4,
        'Decimals Addition',
        `g4-m-dec-${a}-${b}`,
        `What is ${a.toFixed(1)} + ${b.toFixed(1)}?`,
        sum.toFixed(1),
        buildOptions(
          sum.toFixed(1),
          [
            (sum + 0.1).toFixed(1),
            (sum - 0.1).toFixed(1),
            (sum + 1.0).toFixed(1),
            (sum - 1.0).toFixed(1),
          ],
          () => (randInt(30, 99) / 10).toFixed(1)
        ),
        `Line up the decimal points and regroup 10 tenths into 1 whole: ${a.toFixed(1)} + ${b.toFixed(1)} = ${sum.toFixed(1)}.`,
        undefined,
        'medium'
      );
    }
    const base = pick([4, 6, 7, 8, 9]);
    const mult = randInt(3, 8);
    const ans = base * mult;
    return makeQuestion(
      4,
      'Factors & Multiples',
      `g4-m-mult-${base}-${ans}`,
      `Which of these numbers is a multiple of ${base}?`,
      String(ans),
      buildOptions(
        String(ans),
        [String(ans + 1), String(ans + 2), String(ans - 1), String(ans + 3)].filter(
          (n) => Number(n) % base !== 0
        ),
        () => String(randInt(15, 75))
      ),
      `${ans} = ${base} × ${mult}, so ${ans} is a multiple of ${base}.`,
      undefined,
      'medium'
    );
  }

  if (difficulty === 'hard') {
    const kind = randInt(1, 3);
    if (kind === 1) {
      const a = randInt(13, 28);
      const b = randInt(3, 7);
      const ans = a * b;
      return makeQuestion(
        4,
        'Multi-Digit Multiplication',
        `g4-h-mul-${a}-${b}`,
        `What is ${a} × ${b}?`,
        String(ans),
        numericOptions(ans, false, b),
        `Break ${a} into ${Math.floor(a / 10) * 10} + ${a % 10}: (${Math.floor(a / 10) * 10} × ${b}) + (${a % 10} × ${b}) = ${ans}.`,
        undefined,
        'hard'
      );
    }
    if (kind === 2) {
      const b = randInt(3, 7);
      const q = randInt(12, 26);
      const a = b * q;
      return makeQuestion(
        4,
        'Multi-Digit Division',
        `g4-h-div-${a}-${b}`,
        `What is ${a} ÷ ${b}?`,
        String(q),
        numericOptions(q, false, 2),
        `${b} goes into ${a} exactly ${q} times because ${b} × ${q} = ${a}.`,
        undefined,
        'hard'
      );
    }
    const denom = pick([6, 8, 10, 12]);
    const a = randInt(1, Math.floor(denom / 2));
    const b = randInt(1, denom - a - 1);
    const sumNum = a + b;
    const ans = formatFraction(sumNum, denom);
    return makeQuestion(
      4,
      'Adding Fractions',
      `g4-h-fadd-${a}-${b}-${denom}`,
      `Add and simplify if possible: ${a}/${denom} + ${b}/${denom} = ?`,
      ans,
      buildOptions(
        ans,
        [
          `${sumNum}/${denom * 2}`,
          formatFraction(Math.max(1, sumNum - 1), denom),
          formatFraction(Math.min(denom, sumNum + 1), denom),
          `${sumNum + 1}/${denom + 2}`,
        ],
        () => `${randInt(1, denom)}/${denom}`
      ),
      `Keep denominator ${denom} and add numerators: ${a} + ${b} = ${sumNum}, giving ${sumNum}/${denom}${
        ans !== `${sumNum}/${denom}` ? ` (simplifies to ${ans})` : ''
      }.`,
      undefined,
      'hard'
    );
  }

  // IMPOSSIBLE (Grade 4 Boss Challenge)
  const kind = randInt(1, 3);
  if (kind === 1) {
    const w = randInt(5, 9);
    const h = randInt(6, 12);
    const area = w * h;
    const perim = 2 * (w + h);
    return makeQuestion(
      4,
      'Area-to-Perimeter Puzzle',
      `g4-imp-ap-${w}-${h}`,
      `A rectangular cargo bay has an area of ${area} sq m and a width of ${w} m. What is its PERIMETER?`,
      `${perim} m`,
      buildOptions(
        `${perim} m`,
        [`${h} m`, `${w + h} m`, `${perim + 4} m`],
        () => `${randInt(18, 48)} m`
      ),
      `First find length: ${area} ÷ ${w} = ${h} m. Then find perimeter: 2 × (${w} + ${h}) = ${perim} m.`,
      undefined,
      'impossible'
    );
  }
  if (kind === 2) {
    const a = randInt(12, 19);
    const b = randInt(12, 16);
    const prod = a * b;
    return makeQuestion(
      4,
      '2-Digit × 2-Digit Challenge',
      `g4-imp-2x2-${a}-${b}`,
      `Multiply: ${a} × ${b} = ?`,
      String(prod),
      numericOptions(prod, false, 10),
      `Break ${b} into 10 + ${b - 10}: (${a} × 10) + (${a} × ${b - 10}) = ${a * 10} + ${a * (b - 10)} = ${prod}.`,
      undefined,
      'impossible'
    );
  }
  const divisor = pick([3, 4, 6]);
  const q = randInt(6, 10);
  const total = divisor * q;
  const missing = randInt(4, 9);
  const rhs = q * missing;
  return makeQuestion(
    4,
    'Missing Factor Equation',
    `g4-imp-eq-${total}-${divisor}-${missing}`,
    `Find the missing number: (${total} ÷ ${divisor}) × ___ = ${rhs}`,
    String(missing),
    numericOptions(missing, false, 1),
    `First divide ${total} ÷ ${divisor} = ${q}. Then ${q} × ___ = ${rhs}, so ___ = ${rhs} ÷ ${q} = ${missing}.`,
    undefined,
    'impossible'
  );
}

// ============================================================================
// GRADE 5
// ============================================================================
function generateGrade5(difficulty: QuestionDifficulty): MathQuestion {
  if (difficulty === 'easy') {
    const kind = randInt(1, 3);
    if (kind === 1) {
      const pct = pick([10, 50]);
      const whole = pick([20, 40, 60, 80, 100]);
      const ans = (pct / 100) * whole;
      return makeQuestion(
        5,
        'Percentages',
        `g5-e-pct-${pct}-${whole}`,
        `What is ${pct}% of ${whole}?`,
        String(ans),
        numericOptions(ans, false, 5),
        `${pct}% means ${pct}/100. (${pct}/100) × ${whole} = ${ans}.`,
        undefined,
        'easy'
      );
    }
    if (kind === 2) {
      const denom = pick([5, 7, 9]);
      const a = randInt(1, Math.floor(denom / 2));
      const b = randInt(1, Math.floor(denom / 2));
      const ans = `${a + b}/${denom}`;
      return makeQuestion(
        5,
        'Fractions',
        `g5-e-frac-${a}-${b}-${denom}`,
        `Add: ${a}/${denom} + ${b}/${denom} = ?`,
        ans,
        buildOptions(
          ans,
          [`${a + b}/${denom * 2}`, `${a + b + 1}/${denom}`, `${Math.max(1, a + b - 1)}/${denom}`],
          () => `${randInt(1, denom - 1)}/${denom}`
        ),
        `Add the numerators and keep the common denominator ${denom}: ${a + b}/${denom}.`,
        undefined,
        'easy'
      );
    }
    const a = randInt(14, 48);
    const b = pick([10, 20]);
    const ans = a * b;
    return makeQuestion(
      5,
      'Multiplication',
      `g5-e-mul-${a}-${b}`,
      `Calculate: ${a} × ${b} = ?`,
      String(ans),
      numericOptions(ans, false, 10),
      `Multiply ${a} × ${b} = ${ans}.`,
      undefined,
      'easy'
    );
  }

  if (difficulty === 'medium') {
    const kind = randInt(1, 3);
    if (kind === 1) {
      const whole = pick([20, 40, 60, 80, 120]);
      const ans = (25 / 100) * whole;
      return makeQuestion(
        5,
        'Percentages',
        `g5-m-pct-${whole}`,
        `What is 25% of ${whole}?`,
        String(ans),
        numericOptions(ans, false, 5),
        `25% is one-quarter (÷ 4): ${whole} ÷ 4 = ${ans}.`,
        undefined,
        'medium'
      );
    }
    if (kind === 2) {
      const a1 = pick([40, 50, 60, 70]);
      const a2 = pick([40, 50, 60, 70]);
      const a3 = 180 - a1 - a2;
      return makeQuestion(
        5,
        'Geometry (Triangles)',
        `g5-m-tri-${a1}-${a2}`,
        `Two angles inside a triangle measure ${a1}° and ${a2}°. What is the third angle?`,
        `${a3}°`,
        buildOptions(
          `${a3}°`,
          [`${a3 + 10}°`, `${Math.max(10, a3 - 10)}°`, `${a1 + a2}°`],
          () => `${pick([30, 40, 50, 60, 70, 80, 90])}°`
        ),
        `All three angles in a triangle add up to 180°. 180° - (${a1}° + ${a2}°) = ${a3}°.`,
        { type: 'shape', shape: 'triangle', color: '#F59E0B' },
        'medium'
      );
    }
    const a = pick([4, 6, 8, 10, 12]);
    const b = pick([0.5, 1.5, 2.5]);
    const prod = Number((a * b).toFixed(1));
    const ans = String(prod);
    return makeQuestion(
      5,
      'Decimals',
      `g5-m-dec-${a}-${b}`,
      `Multiply: ${a} × ${b} = ?`,
      ans,
      buildOptions(
        ans,
        [
          String(Number((prod * 2).toFixed(1))),
          String(Number((prod + 2).toFixed(1))),
          String(Number((a + b).toFixed(1))),
        ],
        () => String(randInt(4, 32))
      ),
      `${a} × ${b} = ${ans}.`,
      undefined,
      'medium'
    );
  }

  if (difficulty === 'hard') {
    const kind = randInt(1, 4);
    if (kind === 1) {
      const pairs: Array<[number, number, number, number]> = [
        [1, 2, 1, 4],
        [1, 3, 1, 6],
        [2, 3, 1, 6],
        [1, 2, 1, 6],
        [3, 4, 1, 8],
        [2, 5, 3, 10],
      ];
      const [n1, d1, n2, d2] = pick(pairs);
      const num = n1 * d2 + n2 * d1;
      const den = d1 * d2;
      const ans = formatFraction(num, den);
      return makeQuestion(
        5,
        'Unlike Fractions',
        `g5-h-frac-${n1}/${d1}+${n2}/${d2}`,
        `Compute and simplify: ${n1}/${d1} + ${n2}/${d2} = ?`,
        ans,
        buildOptions(
          ans,
          [
            `${n1 + n2}/${d1 + d2}`,
            formatFraction(num + 1, den),
            formatFraction(Math.max(1, num - 1), den),
          ],
          () => `${randInt(1, 7)}/${pick([4, 6, 8, 10])}`
        ),
        `Find a common denominator (${den}): ${n1 * d2}/${den} + ${n2 * d1}/${den} = ${num}/${den} = ${ans}.`,
        undefined,
        'hard'
      );
    }
    if (kind === 2) {
      const l = randInt(3, 6);
      const w = randInt(2, 5);
      const h = randInt(2, 4);
      const vol = l * w * h;
      return makeQuestion(
        5,
        'Geometry (Volume)',
        `g5-h-vol-${l}-${w}-${h}`,
        `A space supply crate is ${l} m long, ${w} m wide, and ${h} m tall. What is its volume?`,
        `${vol} cubic m`,
        buildOptions(
          `${vol} cubic m`,
          [`${l + w + h} cubic m`, `${l * w + h} cubic m`, `${vol + 6} cubic m`],
          () => `${randInt(12, 95)} cubic m`
        ),
        `Volume = length × width × height = ${l} × ${w} × ${h} = ${vol} cubic meters.`,
        undefined,
        'hard'
      );
    }
    if (kind === 3) {
      const divisor = pick([6, 8, 9, 12]);
      const quotient = randInt(12, 24);
      const dividend = divisor * quotient;
      return makeQuestion(
        5,
        'Multi-Digit Division',
        `g5-h-div-${dividend}-${divisor}`,
        `Calculate: ${dividend} ÷ ${divisor} = ?`,
        String(quotient),
        numericOptions(quotient, false, 2),
        `${divisor} × ${quotient} = ${dividend}, so ${dividend} ÷ ${divisor} = ${quotient}.`,
        undefined,
        'hard'
      );
    }
    const perPack = pick([6, 8, 10, 12]);
    const packs = randInt(4, 7);
    const used = randInt(5, 14);
    const remaining = perPack * packs - used;
    return makeQuestion(
      5,
      'Multi-Step Word Problem',
      `g5-h-wp-${packs}-${perPack}-${used}`,
      `Astronauts packed ${packs} boxes with ${perPack} energy bars each. After eating ${used} bars on the trip, how many bars are left?`,
      String(remaining),
      numericOptions(remaining, false, 3),
      `Multiply ${packs} × ${perPack} = ${packs * perPack} bars, then subtract ${used}: ${packs * perPack} - ${used} = ${remaining}.`,
      undefined,
      'hard'
    );
  }

  // IMPOSSIBLE (Grade 5 Boss Challenge)
  const kind = randInt(1, 3);
  if (kind === 1) {
    const l = 4;
    const w = randInt(3, 6);
    const h = randInt(2, 5);
    const totalVol = l * w * h; // guaranteed multiple of 4
    const pct = pick([25, 50]);
    const filled = (totalVol * pct) / 100;
    const empty = totalVol - filled;
    return makeQuestion(
      5,
      'Volume & Percent Puzzle',
      `g5-imp-volpct-${w}-${h}-${pct}`,
      `A ${l} m × ${w} m × ${h} m cargo tank is ${pct}% filled with fuel. How many cubic meters of the tank are still EMPTY?`,
      `${empty} cubic m`,
      buildOptions(
        `${empty} cubic m`,
        [`${filled} cubic m`, `${totalVol} cubic m`, `${empty + 6} cubic m`],
        () => `${randInt(10, 90)} cubic m`
      ),
      `Total volume = ${l} × ${w} × ${h} = ${totalVol} cubic m. ${pct}% filled is ${filled} cubic m, leaving ${totalVol} - ${filled} = ${empty} cubic m empty.`,
      undefined,
      'impossible'
    );
  }
  if (kind === 2) {
    const a = randInt(5, 14);
    const b = randInt(3, 7);
    const diff = pick([4, 6, 8, 10]);
    const d = randInt(3, 7);
    const c = d + diff;
    const ans = a + (b * diff) / 2;
    return makeQuestion(
      5,
      'Order of Operations',
      `g5-imp-pemdas-${a}-${b}-${c}-${d}`,
      `Evaluate using order of operations: ${a} + ${b} × (${c} - ${d}) ÷ 2 = ?`,
      String(ans),
      numericOptions(ans, false, 3),
      `Parentheses first: ${c} - ${d} = ${diff}. Next multiply & divide left-to-right: ${b} × ${diff} ÷ 2 = ${(b * diff) / 2}. Finally add ${a}: ${a} + ${(b * diff) / 2} = ${ans}.`,
      undefined,
      'impossible'
    );
  }
  const puzzles: Array<{
    expr: string;
    ans: string;
    expl: string;
  }> = [
    {
      expr: '5/6 + 1/2 - 1/3',
      ans: '1',
      expl: 'Convert to sixths: 5/6 + 3/6 - 2/6 = 6/6 = 1.',
    },
    {
      expr: '3/4 + 1/2 - 3/8',
      ans: '7/8',
      expl: 'Convert to eighths: 6/8 + 4/8 - 3/8 = 7/8.',
    },
    {
      expr: '2/3 + 3/4 - 5/12',
      ans: '1',
      expl: 'Convert to twelfths: 8/12 + 9/12 - 5/12 = 12/12 = 1.',
    },
    {
      expr: '5/8 + 1/2 - 1/4',
      ans: '7/8',
      expl: 'Convert to eighths: 5/8 + 4/8 - 2/8 = 7/8.',
    },
  ];
  const chosen = pick(puzzles);
  return makeQuestion(
    5,
    'Triple Fraction Challenge',
    `g5-imp-f3-${chosen.expr}`,
    `Compute and simplify: ${chosen.expr} = ?`,
    chosen.ans,
    buildOptions(
      chosen.ans,
      ['1/2', '3/4', '5/8', '1/4', '2/3'],
      () => `${randInt(1, 7)}/8`
    ),
    chosen.expl,
    undefined,
    'impossible'
  );
}

// ============================================================================
// GRADE 6
// ============================================================================
function generateGrade6(difficulty: QuestionDifficulty): MathQuestion {
  if (difficulty === 'easy') {
    const kind = randInt(1, 3);
    if (kind === 1) {
      const a = randInt(-8, -1);
      const b = randInt(2, 12);
      const sum = a + b;
      return makeQuestion(
        6,
        'Integers',
        `g6-e-int-${a}-${b}`,
        `Evaluate: ${a} + ${b} = ?`,
        String(sum),
        numericOptions(sum, true, 1),
        `Start at ${a} on the number line and move ${b} units right to reach ${sum}.`,
        undefined,
        'easy'
      );
    }
    if (kind === 2) {
      const a = randInt(-6, -2);
      const c = randInt(-6, -2);
      const prod = a * c;
      return makeQuestion(
        6,
        'Integers',
        `g6-e-intmul-${a}-${c}`,
        `Evaluate: (${a}) × (${c}) = ?`,
        String(prod),
        numericOptions(prod, true, 2),
        `Multiplying two negative numbers gives a positive number: (${a}) × (${c}) = ${prod}.`,
        undefined,
        'easy'
      );
    }
    const coef = randInt(2, 6);
    const x = randInt(2, 9);
    const rhs = coef * x;
    return makeQuestion(
      6,
      'One-Step Algebra',
      `g6-e-alg-${coef}-${x}`,
      `Solve for x: ${coef}x = ${rhs}`,
      `x = ${x}`,
      buildOptions(`x = ${x}`, [`x = ${x + 2}`, `x = ${Math.max(1, x - 2)}`, `x = ${x + 1}`], () => `x = ${randInt(1, 12)}`),
      `Divide both sides by ${coef}: ${rhs} ÷ ${coef} = ${x}, so x = ${x}.`,
      undefined,
      'easy'
    );
  }

  if (difficulty === 'medium') {
    const kind = randInt(1, 3);
    if (kind === 1) {
      const n1 = randInt(1, 2);
      const d1 = pick([2, 3, 4]);
      const n2 = 1;
      const d2 = pick([2, 3, 4]);
      const ans = formatFraction(n1 * n2, d1 * d2);
      return makeQuestion(
        6,
        'Fraction Multiplication',
        `g6-m-fmul-${n1}/${d1}*${n2}/${d2}`,
        `Multiply and simplify: (${n1}/${d1}) × (${n2}/${d2}) = ?`,
        ans,
        buildOptions(
          ans,
          [
            formatFraction(n1 * d2, d1 * n2),
            formatFraction(n1 + n2, d1 + d2),
            formatFraction(n1 * n2 + 1, d1 * d2),
          ],
          () => `${randInt(1, 5)}/${pick([4, 6, 8, 9, 12])}`
        ),
        `Multiply numerators (${n1}×${n2}=${n1 * n2}) and denominators (${d1}×${d2}=${d1 * d2}), then simplify to ${ans}.`,
        undefined,
        'medium'
      );
    }
    if (kind === 2) {
      const base = randInt(2, 6) * 2;
      const height = randInt(2, 6);
      const area = (base * height) / 2;
      return makeQuestion(
        6,
        'Geometry (Triangles)',
        `g6-m-tri-${base}-${height}`,
        `A triangular solar wing has a base of ${base} m and a height of ${height} m. What is its area?`,
        `${area} sq m`,
        buildOptions(
          `${area} sq m`,
          [`${base * height} sq m`, `${base + height} sq m`, `${area + 4} sq m`],
          () => `${randInt(6, 40)} sq m`
        ),
        `Area of a triangle = ½ × base × height = ½ × ${base} × ${height} = ${area} sq m.`,
        { type: 'shape', shape: 'triangle', color: '#38BDF8' },
        'medium'
      );
    }
    const totalLiters = pick([40, 60, 80, 100]);
    const usedPct = pick([10, 50]);
    const usedLiters = (totalLiters * usedPct) / 100;
    const remaining = totalLiters - usedLiters;
    return makeQuestion(
      6,
      'Percentages',
      `g6-m-pct-${totalLiters}-${usedPct}`,
      `A spacecraft tank holds ${totalLiters} liters of fuel and uses ${usedPct}% during launch. How many liters remain?`,
      `${remaining} L`,
      buildOptions(
        `${remaining} L`,
        [`${usedLiters} L`, `${remaining + 10} L`, `${Math.max(5, totalLiters - usedPct)} L`],
        () => `${randInt(10, 90)} L`
      ),
      `${usedPct}% of ${totalLiters} L is ${usedLiters} L. Subtract: ${totalLiters} - ${usedLiters} = ${remaining} L.`,
      undefined,
      'medium'
    );
  }

  if (difficulty === 'hard') {
    const kind = randInt(1, 5);
    if (kind === 1) {
      const n1 = randInt(1, 3);
      const d1 = pick([2, 3, 4, 5]);
      const n2 = randInt(1, 2);
      const d2 = pick([2, 3, 4]);
      const ans = formatFraction(n1 * d2, d1 * n2);
      return makeQuestion(
        6,
        'Fraction Division',
        `g6-h-fdiv-${n1}/${d1}/${n2}/${d2}`,
        `Divide and simplify: (${n1}/${d1}) ÷ (${n2}/${d2}) = ?`,
        ans,
        buildOptions(
          ans,
          [
            formatFraction(n1 * n2, d1 * d2),
            formatFraction(d1 * n2, n1 * d2),
            formatFraction(n1 + d2, d1 + n2),
          ],
          () => `${randInt(1, 6)}/${pick([2, 3, 4, 6])}`
        ),
        `Keep, Change, Flip: (${n1}/${d1}) × (${d2}/${n2}) = ${n1 * d2}/${d1 * n2} = ${ans}.`,
        undefined,
        'hard'
      );
    }
    if (kind === 2) {
      const totalLiters = pick([40, 80, 100, 120]);
      const usedPct = pick([20, 25]);
      const usedLiters = (totalLiters * usedPct) / 100;
      const remaining = totalLiters - usedLiters;
      return makeQuestion(
        6,
        'Decimals & Percentages',
        `g6-h-pct-${totalLiters}-${usedPct}`,
        `A spacecraft tank holds ${totalLiters} liters of fuel and uses ${usedPct}% during launch. How many liters of fuel remain?`,
        `${remaining} L`,
        buildOptions(
          `${remaining} L`,
          [`${usedLiters} L`, `${remaining + 10} L`, `${Math.max(5, totalLiters - usedPct)} L`],
          () => `${randInt(10, 95)} L`
        ),
        `${usedPct}% of ${totalLiters} L is ${usedLiters} L used. Subtract: ${totalLiters} - ${usedLiters} = ${remaining} L.`,
        undefined,
        'hard'
      );
    }
    if (kind === 3) {
      const ratioA = randInt(2, 4);
      const ratioB = randInt(3, 5);
      const scale = randInt(3, 6);
      const givenA = ratioA * scale;
      const ansB = ratioB * scale;
      return makeQuestion(
        6,
        'Ratios',
        `g6-h-rat-${ratioA}:${ratioB}-${scale}`,
        `Spacecraft fuel uses oxygen and hydrogen in a ratio of ${ratioA} : ${ratioB}. If you use ${givenA} liters of oxygen, how many liters of hydrogen do you need?`,
        String(ansB),
        numericOptions(ansB, false, ratioB),
        `Since ${ratioA} × ${scale} = ${givenA}, multiply the hydrogen part by ${scale}: ${ratioB} × ${scale} = ${ansB} liters.`,
        undefined,
        'hard'
      );
    }
    if (kind === 4) {
      const coef = randInt(2, 5);
      const x = randInt(3, 9);
      const constant = randInt(3, 12);
      const rhs = coef * x + constant;
      return makeQuestion(
        6,
        'Two-Step Algebra',
        `g6-h-alg-${coef}x+${constant}=${rhs}`,
        `Solve for x: ${coef}x + ${constant} = ${rhs}`,
        `x = ${x}`,
        buildOptions(
          `x = ${x}`,
          [`x = ${x + 2}`, `x = ${Math.max(1, x - 2)}`, `x = ${x + 1}`],
          () => `x = ${randInt(2, 12)}`
        ),
        `Subtract ${constant} from both sides: ${coef}x = ${rhs - constant}. Divide by ${coef}: x = ${x}.`,
        undefined,
        'hard'
      );
    }
    const speed = pick([150, 200, 250, 300]);
    const hours = randInt(2, 5);
    const bonusKm = pick([75, 125, 150]);
    const total = speed * hours + bonusKm;
    return makeQuestion(
      6,
      'Multi-Step Word Problem',
      `g6-h-wp-${speed}-${hours}-${bonusKm}`,
      `A shuttle flies at ${speed} km/h for ${hours} hours, then boosts an extra ${bonusKm} km to enter orbit. What is the total distance traveled?`,
      `${total.toLocaleString()} km`,
      buildOptions(
        `${total.toLocaleString()} km`,
        [
          `${(speed * hours).toLocaleString()} km`,
          `${(speed + hours + bonusKm).toLocaleString()} km`,
          `${(total + 100).toLocaleString()} km`,
        ],
        () => `${randInt(4, 18) * 100} km`
      ),
      `Multiply speed × time: ${speed} × ${hours} = ${speed * hours} km. Add ${bonusKm} km to get ${total.toLocaleString()} km.`,
      undefined,
      'hard'
    );
  }

  // IMPOSSIBLE (Grade 6 Boss Challenge)
  const kind = randInt(1, 3);
  if (kind === 1) {
    const outer = randInt(2, 4);
    const innerCoef = randInt(2, 3);
    const innerSub = randInt(1, 4);
    const x = randInt(3, 7);
    const extra = randInt(4, 9);
    const rhs = outer * (innerCoef * x - innerSub) + extra;
    return makeQuestion(
      6,
      'Boss Algebra',
      `g6-imp-alg-${outer}-${innerCoef}-${innerSub}-${x}-${extra}`,
      `Solve for x: ${outer}(${innerCoef}x - ${innerSub}) + ${extra} = ${rhs}`,
      `x = ${x}`,
      buildOptions(
        `x = ${x}`,
        [`x = ${x + 1}`, `x = ${Math.max(1, x - 1)}`, `x = ${x + 2}`],
        () => `x = ${randInt(2, 10)}`
      ),
      `Subtract ${extra}: ${outer}(${innerCoef}x - ${innerSub}) = ${rhs - extra}. Divide by ${outer}: ${innerCoef}x - ${innerSub} = ${(rhs - extra) / outer}. Add ${innerSub} and divide by ${innerCoef}: x = ${x}.`,
      undefined,
      'impossible'
    );
  }
  if (kind === 2) {
    const tank = pick([120, 160, 200]);
    const afterLaunch = tank * 0.75; // 25% used
    const finalRemaining = (afterLaunch * 2) / 3; // 1/3 of remaining used
    return makeQuestion(
      6,
      'Two-Stage Fuel Burn',
      `g6-imp-fuel-${tank}`,
      `A tank holds ${tank} L of fuel. Liftoff uses 25%. Then an orbit burn uses 1/3 of the REMAINING fuel. How many liters are left?`,
      `${finalRemaining} L`,
      buildOptions(
        `${finalRemaining} L`,
        [`${afterLaunch} L`, `${tank - tank / 4 - tank / 3} L`, `${finalRemaining - 15} L`],
        () => `${randInt(30, 120)} L`
      ),
      `After 25% liftoff burn: ${tank} - ${tank * 0.25} = ${afterLaunch} L left. Orbit burn uses 1/3 of ${afterLaunch} (${afterLaunch / 3} L), leaving ${finalRemaining} L.`,
      undefined,
      'impossible'
    );
  }
  const base = randInt(3, 6);
  const b = randInt(2, 4);
  const c = randInt(2, 5);
  const d = randInt(4, 10);
  const ans = base * base + b * c - d;
  return makeQuestion(
    6,
    'Exponents & Integers',
    `g6-imp-int-${base}-${b}-${c}-${d}`,
    `Evaluate: (-${base})² - ${b} × (-${c}) + (-${d}) = ?`,
    String(ans),
    numericOptions(ans, true, 4),
    `(-${base})² = ${base * base}. Subtracting ${b} × (-${c}) adds ${b * c}. Then add (-${d}): ${base * base} + ${b * c} - ${d} = ${ans}.`,
    undefined,
    'impossible'
  );
}

// ============================================================================
// Public Question Generator with Anti-Repeat Window
// ============================================================================
const ALL_DIFFICULTIES: readonly QuestionDifficulty[] = [
  'easy',
  'medium',
  'hard',
  'impossible',
];

function generateForGradeAndDifficulty(
  grade: GradeLevel,
  difficulty: QuestionDifficulty
): MathQuestion {
  switch (grade) {
    case 1:
      return generateGrade1(difficulty);
    case 2:
      return generateGrade2(difficulty);
    case 3:
      return generateGrade3(difficulty);
    case 4:
      return generateGrade4(difficulty);
    case 5:
      return generateGrade5(difficulty);
    case 6:
    default:
      return generateGrade6(difficulty);
  }
}

export function generateMathQuestion(
  grade: GradeLevel,
  recentFingerprints: string[],
  level: QuestionLevel = 'mix'
): MathQuestion {
  const recentSet = new Set(recentFingerprints.slice(-30));
  for (let attempt = 0; attempt < 24; attempt++) {
    const targetDifficulty: QuestionDifficulty =
      level === 'mix' ? pick(ALL_DIFFICULTIES) : level;
    const q = generateForGradeAndDifficulty(grade, targetDifficulty);
    if (!recentSet.has(q.fingerprint)) {
      return q;
    }
  }
  const fallbackDifficulty: QuestionDifficulty =
    level === 'mix' ? pick(ALL_DIFFICULTIES) : level;
  return generateForGradeAndDifficulty(grade, fallbackDifficulty);
}
