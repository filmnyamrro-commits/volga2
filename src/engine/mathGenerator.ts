import {
  GradeLevel,
  HARD_QUESTION_SECONDS,
  MathQuestion,
  QuestionDifficulty,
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
  difficulty: QuestionDifficulty = 'standard'
): MathQuestion {
  return {
    id: `${grade}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    fingerprint,
    grade,
    topic,
    difficulty,
    timeLimitSeconds:
      difficulty === 'hard' ? HARD_QUESTION_SECONDS : STANDARD_QUESTION_SECONDS,
    prompt,
    options: optionsData.options,
    correctIndex: optionsData.correctIndex,
    correctAnswer,
    explanation,
    visual,
  };
}

// ============================================================================
// GRADE 1: Basic add/sub, numbers up to 100, counting, simple patterns, shapes
// ============================================================================
function generateGrade1(): MathQuestion {
  const kind = randInt(1, 5);

  if (kind === 1) {
    // Easy basic addition & subtraction
    const isAdd = Math.random() < 0.58;
    if (isAdd) {
      const useTens = Math.random() < 0.3;
      const a = useTens ? randInt(1, 5) * 10 : randInt(1, 10);
      const b = useTens ? randInt(1, 4) * 10 : randInt(1, 9);
      const sum = a + b;
      return makeQuestion(
        1,
        'Addition',
        `g1-add-${a}-${b}`,
        `What is ${a} + ${b}?`,
        String(sum),
        numericOptions(sum),
        `Start at ${a} and count forward ${b} more to get ${sum}.`
      );
    } else {
      const a = randInt(5, 16);
      const b = randInt(1, Math.min(a - 1, 7));
      const ans = a - b;
      return makeQuestion(
        1,
        'Subtraction',
        `g1-sub-${a}-${b}`,
        `What is ${a} - ${b}?`,
        String(ans),
        numericOptions(ans),
        `Start at ${a} and take away ${b}. You land on ${ans}.`
      );
    }
  }

  if (kind === 2) {
    // Numbers up to 100 (tens & ones or comparison)
    if (Math.random() < 0.5) {
      const tens = randInt(2, 9);
      const ones = randInt(1, 9);
      const num = tens * 10 + ones;
      return makeQuestion(
        1,
        'Numbers up to 100',
        `g1-place-${tens}-${ones}`,
        `Which number has ${tens} tens and ${ones} ones?`,
        String(num),
        buildOptions(
          String(num),
          [String(ones * 10 + tens), String(tens + ones), String(num + 10), String(num - 10)],
          () => String(randInt(11, 99))
        ),
        `${tens} tens equals ${tens * 10}, plus ${ones} ones makes ${num}.`
      );
    } else {
      const a = randInt(15, 95);
      const b = a + pick([-12, -5, 5, 12]);
      const clampedB = Math.max(10, Math.min(99, b === a ? a + 3 : b));
      const symbol = a > clampedB ? '>' : '<';
      return makeQuestion(
        1,
        'Comparing Numbers',
        `g1-cmp-${a}-${clampedB}`,
        `Which symbol makes this true: ${a}  ___  ${clampedB}?`,
        symbol,
        buildOptions(symbol, ['>', '<', '=', '+'], () => pick(['>', '<', '='])),
        `${a} is ${a > clampedB ? 'greater than' : 'less than'} ${clampedB}, so ${a} ${symbol} ${clampedB}.`
      );
    }
  }

  if (kind === 3) {
    // Counting & skip counting
    const step = pick([2, 5, 10]);
    const start = step * randInt(1, 5);
    const seq = [start, start + step, start + step * 2, start + step * 3];
    const ans = start + step * 4;
    return makeQuestion(
      1,
      'Skip Counting',
      `g1-skip-${step}-${start}`,
      `Count by ${step}s to find the next number: ${seq.join(', ')}, ___`,
      String(ans),
      numericOptions(ans, false, step),
      `Each number goes up by ${step}. ${seq[3]} + ${step} = ${ans}.`
    );
  }

  if (kind === 4) {
    // Simple patterns
    const patternType = randInt(1, 2);
    if (patternType === 1) {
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
        `g1-pat-ab-${items[0]}`,
        `What comes next in the pattern? ${seq.join(' · ')} · ___`,
        ans,
        buildOptions(ans, [items[0], 'Asteroid', 'Galaxy'], () =>
          pick(['Star', 'Moon', 'Sun', 'Planet', 'Rocket', 'Comet'])
        ),
        `The pattern repeats ${items[0]}, ${items[1]}. After ${items[0]} comes ${ans}!`
      );
    } else {
      const start = randInt(2, 20);
      const add = pick([1, 2, 3]);
      const n1 = start;
      const n2 = start + add;
      const n3 = start + add * 2;
      const n4 = start + add * 3;
      return makeQuestion(
        1,
        'Number Patterns',
        `g1-pat-num-${start}-${add}`,
        `What number fills the blank? ${n1}, ${n2}, ___, ${n4}`,
        String(n3),
        numericOptions(n3),
        `The pattern adds ${add} each time. ${n2} + ${add} = ${n3}.`
      );
    }
  }

  // Basic shapes
  const shapes: Array<{
    shape: 'triangle' | 'square' | 'rectangle' | 'circle' | 'pentagon' | 'hexagon';
    name: string;
    sides: number;
    color: string;
  }> = [
    { shape: 'triangle', name: 'Triangle', sides: 3, color: '#38BDF8' },
    { shape: 'square', name: 'Square', sides: 4, color: '#F59E0B' },
    { shape: 'rectangle', name: 'Rectangle', sides: 4, color: '#10B981' },
    { shape: 'circle', name: 'Circle', sides: 0, color: '#FB7185' },
    { shape: 'pentagon', name: 'Pentagon', sides: 5, color: '#A78BFA' },
    { shape: 'hexagon', name: 'Hexagon', sides: 6, color: '#22D3EE' },
  ];
  const chosen = pick(shapes);
  if (Math.random() < 0.6) {
    return makeQuestion(
      1,
      'Basic Shapes',
      `g1-shape-name-${chosen.shape}`,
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
      { type: 'shape', shape: chosen.shape, color: chosen.color }
    );
  } else {
    const cornerShape = pick(shapes.filter((s) => s.sides > 0));
    return makeQuestion(
      1,
      'Basic Shapes',
      `g1-shape-sides-${cornerShape.shape}`,
      `How many sides does a ${cornerShape.name.toLowerCase()} have?`,
      String(cornerShape.sides),
      buildOptions(String(cornerShape.sides), ['3', '4', '5', '6', '8'], () =>
        String(randInt(2, 8))
      ),
      `Count the straight edges of the ${cornerShape.name.toLowerCase()}: it has ${cornerShape.sides} sides.`,
      { type: 'shape', shape: cornerShape.shape, color: cornerShape.color }
    );
  }
}

// ============================================================================
// GRADE 2: Larger add/sub, basic mult/div, number patterns, measurement
// ============================================================================
function generateGrade2(): MathQuestion {
  const kind = randInt(1, 5);

  if (kind === 1) {
    // Friendly 2-digit addition & subtraction
    if (Math.random() < 0.55) {
      const a = randInt(12, 45);
      const b = pick([10, 11, 12, 15, 20, 25]);
      const sum = a + b;
      const carries = (a % 10) + (b % 10) >= 10;
      return makeQuestion(
        2,
        'Addition',
        `g2-add-${a}-${b}`,
        `A space probe traveled ${a} km in the morning and ${b} km in the afternoon. How many km did it travel in total?`,
        String(sum),
        numericOptions(sum, false, 5),
        `Add ${a} + ${b} = ${sum} km.`,
        undefined,
        carries ? 'hard' : 'standard'
      );
    } else {
      const a = randInt(25, 80);
      const b = pick([5, 10, 12, 15, 20]);
      const ans = a - b;
      return makeQuestion(
        2,
        'Subtraction',
        `g2-sub-${a}-${b}`,
        `What is ${a} - ${b}?`,
        String(ans),
        numericOptions(ans, false, 5),
        `Subtract ${b} from ${a} to get ${ans}.`
      );
    }
  }

  if (kind === 2) {
    // Easy basic multiplication (2, 3, 4, 5, 10)
    const groups = randInt(2, 5);
    const perGroup = pick([2, 3, 4, 5, 10]);
    const ans = groups * perGroup;
    return makeQuestion(
      2,
      'Basic Multiplication',
      `g2-mul-${groups}-${perGroup}`,
      `There are ${groups} star clusters with ${perGroup} bright stars in each. How many stars are there in all?`,
      String(ans),
      numericOptions(ans, false, perGroup),
      `${groups} groups of ${perGroup} is ${groups} × ${perGroup} = ${ans} stars.`,
      { type: 'star_groups', groups, perGroup }
    );
  }

  if (kind === 3) {
    // Easy basic division
    const divisor = pick([2, 3, 4, 5]);
    const quotient = randInt(2, 6);
    const total = divisor * quotient;
    return makeQuestion(
      2,
      'Basic Division',
      `g2-div-${total}-${divisor}`,
      `${total} moon rocks are shared equally among ${divisor} astronauts. How many moon rocks does each astronaut get?`,
      String(quotient),
      numericOptions(quotient, false, 1),
      `Divide ${total} by ${divisor}: since ${divisor} × ${quotient} = ${total}, each astronaut gets ${quotient}.`
    );
  }

  if (kind === 4) {
    // Number patterns
    const step = pick([3, 4, 5, 10, 25]);
    const isUp = Math.random() < 0.7;
    if (isUp) {
      const s = randInt(10, 60);
      const seq = [s, s + step, s + step * 2, s + step * 3];
      const ans = s + step * 4;
      return makeQuestion(
        2,
        'Number Patterns',
        `g2-pat-up-${s}-${step}`,
        `Find the next number in the sequence: ${seq.join(', ')}, ___`,
        String(ans),
        numericOptions(ans, false, step),
        `The rule is +${step}. Adding ${step} to ${seq[3]} gives ${ans}.`
      );
    } else {
      const s = randInt(60, 120);
      const seq = [s, s - step, s - step * 2, s - step * 3];
      const ans = s - step * 4;
      return makeQuestion(
        2,
        'Number Patterns',
        `g2-pat-dn-${s}-${step}`,
        `Find the next number in the pattern: ${seq.join(', ')}, ___`,
        String(ans),
        numericOptions(ans, false, step),
        `The pattern counts down by ${step} each time. ${seq[3]} - ${step} = ${ans}.`
      );
    }
  }

  // Measurement
  const mType = randInt(1, 2);
  if (mType === 1) {
    const meters = randInt(2, 9);
    const cm = meters * 100;
    return makeQuestion(
      2,
      'Measurement',
      `g2-meas-m-${meters}`,
      `Remember: 1 meter = 100 centimeters. How many centimeters are in ${meters} meters?`,
      `${cm} cm`,
      buildOptions(
        `${cm} cm`,
        [`${meters * 10} cm`, `${meters + 100} cm`, `${cm + 100} cm`],
        () => `${randInt(1, 12) * 100} cm`
      ),
      `Since 1 meter = 100 cm, multiply ${meters} × 100 = ${cm} cm.`
    );
  } else {
    const a = randInt(15, 45);
    const b = randInt(12, 35);
    const diff = Math.abs(a - b);
    const bigger = Math.max(a, b);
    const smaller = Math.min(a, b);
    const finalDiff = bigger === smaller ? 8 : diff;
    const adjBigger = bigger === smaller ? bigger + 8 : bigger;
    return makeQuestion(
      2,
      'Measurement',
      `g2-meas-len-${adjBigger}-${smaller}`,
      `Rover A is ${adjBigger} cm long and Rover B is ${smaller} cm long. How many centimeters longer is Rover A?`,
      `${finalDiff} cm`,
      buildOptions(
        `${finalDiff} cm`,
        [`${adjBigger + smaller} cm`, `${finalDiff + 5} cm`, `${Math.max(1, finalDiff - 4)} cm`],
        () => `${randInt(3, 50)} cm`
      ),
      `Subtract to compare lengths: ${adjBigger} cm - ${smaller} cm = ${finalDiff} cm.`,
      undefined,
      'hard'
    );
  }
}

// ============================================================================
// GRADE 3: Mult/div, fractions intro, telling time, perimeter, place value
// ============================================================================
function generateGrade3(): MathQuestion {
  const kind = randInt(1, 5);

  if (kind === 1) {
    // Friendly multiplication & division facts
    const a = pick([2, 3, 4, 5, 6, 8, 10]);
    const b = randInt(2, 8);
    const prod = a * b;
    if (Math.random() < 0.5) {
      return makeQuestion(
        3,
        'Multiplication',
        `g3-mul-${a}-${b}`,
        `What is ${a} × ${b}?`,
        String(prod),
        numericOptions(prod, false, a),
        `${a} groups of ${b} equals ${prod}.`
      );
    } else {
      return makeQuestion(
        3,
        'Division',
        `g3-div-${prod}-${a}`,
        `What is ${prod} ÷ ${a}?`,
        String(b),
        numericOptions(b, false, 1),
        `Think: ${a} × ? = ${prod}. Since ${a} × ${b} = ${prod}, the answer is ${b}.`
      );
    }
  }

  if (kind === 2) {
    // Fractions introduction with visual fraction bar
    const denom = pick([2, 3, 4, 6]);
    const numer = randInt(1, denom - 1);
    const ans = `${numer}/${denom}`;
    return makeQuestion(
      3,
      'Fractions',
      `g3-frac-${numer}-${denom}`,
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
        () => `${randInt(1, 5)}/${pick([2, 3, 4, 6])}`
      ),
      `${numer} out of ${denom} equal parts are shaded, which is the fraction ${ans}.`,
      { type: 'fraction_bar', numerator: numer, denominator: denom, accentColor: '#38BDF8' }
    );
  }

  if (kind === 3) {
    // Telling Time (clock reading & hours-to-minutes conversion — no money)
    if (Math.random() < 0.55) {
      const hours = randInt(1, 11);
      const minutes = pick([0, 30, 15]);
      const minStr = minutes === 0 ? '00' : String(minutes);
      const ans = `${hours}:${minStr}`;
      return makeQuestion(
        3,
        'Reading Time',
        `g3-time-${hours}-${minutes}`,
        `What time is shown on this spacecraft clock?`,
        ans,
        buildOptions(
          ans,
          [
            `${hours}:${minutes === 30 ? '15' : '30'}`,
            `${hours === 12 ? 1 : hours + 1}:${minStr}`,
            `${hours}:${minutes === 0 ? '45' : '00'}`,
          ],
          () => `${randInt(1, 12)}:${pick(['00', '15', '30', '45'])}`
        ),
        `The shorter hour hand points to ${hours} and the longer minute hand points to ${minutes} minutes, so the time is ${ans}.`,
        { type: 'clock', hours, minutes }
      );
    } else {
      const hours = randInt(2, 5);
      const mins = hours * 60;
      return makeQuestion(
        3,
        'Telling Time',
        `g3-mins-${hours}`,
        `There are 60 minutes in 1 hour. How many minutes are in ${hours} hours?`,
        `${mins} min`,
        buildOptions(
          `${mins} min`,
          [`${mins + 60} min`, `${mins - 60} min`, `${hours * 100} min`],
          () => `${randInt(1, 7) * 60} min`
        ),
        `Multiply ${hours} hours × 60 minutes = ${mins} minutes.`,
        undefined,
        'hard'
      );
    }
  }

  if (kind === 4) {
    // Perimeter (small friendly sides)
    const w = randInt(3, 8);
    const h = randInt(2, 6);
    const perim = 2 * (w + h);
    return makeQuestion(
      3,
      'Perimeter',
      `g3-perim-${w}-${h}`,
      `Find the perimeter of this solar panel rectangle.`,
      `${perim} m`,
      buildOptions(
        `${perim} m`,
        [`${w + h} m`, `${w * h} m`, `${perim + 4} m`],
        () => `${randInt(10, 32)} m`
      ),
      `Perimeter is the distance all the way around: ${w} + ${h} + ${w} + ${h} = ${perim} m.`,
      { type: 'rectangle_dimensions', width: w, height: h, unit: 'm', highlight: 'perimeter' },
      'hard'
    );
  }

  // Place value
  const th = randInt(1, 8);
  const hu = randInt(1, 9);
  const te = randInt(1, 9);
  const on = randInt(1, 9);
  // Ensure distinct digits for unambiguous place value question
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
  void hu;
  void te;
  void on;
  return makeQuestion(
    3,
    'Place Value',
    `g3-pv-${numStr}-${placeChoice.place}`,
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
    `The digit ${placeChoice.digit} is in the ${placeChoice.place} place, so its value is ${placeChoice.val}.`
  );
}

// ============================================================================
// GRADE 4: Larger mult/div, fractions, decimals intro, factors/multiples, area
// ============================================================================
function generateGrade4(): MathQuestion {
  const kind = randInt(1, 5);

  if (kind === 1) {
    // Friendly multi-digit mult & div
    if (Math.random() < 0.5) {
      const a = randInt(11, 24);
      const b = randInt(2, 5);
      const ans = a * b;
      return makeQuestion(
        4,
        'Multi-Digit Multiplication',
        `g4-mul-${a}-${b}`,
        `What is ${a} × ${b}?`,
        String(ans),
        numericOptions(ans, false, b),
        `Break ${a} into ${Math.floor(a / 10) * 10} + ${a % 10}: (${Math.floor(a / 10) * 10} × ${b}) + (${a % 10} × ${b}) = ${ans}.`,
        undefined,
        'hard'
      );
    } else {
      const b = randInt(2, 5);
      const q = randInt(10, 25);
      const a = b * q;
      return makeQuestion(
        4,
        'Multi-Digit Division',
        `g4-div-${a}-${b}`,
        `What is ${a} ÷ ${b}?`,
        String(q),
        numericOptions(q, false, 2),
        `${b} goes into ${a} exactly ${q} times because ${b} × ${q} = ${a}.`,
        undefined,
        'hard'
      );
    }
  }

  if (kind === 2) {
    // Fractions: equivalent or adding like denominators
    if (Math.random() < 0.5) {
      const denom = pick([4, 6, 8, 10]);
      const a = randInt(1, Math.floor(denom / 2));
      const b = randInt(1, denom - a - 1);
      const sumNum = a + b;
      const ans = formatFraction(sumNum, denom);
      return makeQuestion(
        4,
        'Adding Fractions',
        `g4-fadd-${a}-${b}-${denom}`,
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
        `Keep the denominator ${denom} and add the numerators: ${a} + ${b} = ${sumNum}, giving ${sumNum}/${denom}${
          ans !== `${sumNum}/${denom}` ? ` (which simplifies to ${ans})` : ''
        }.`,
        undefined,
        'hard'
      );
    } else {
      const baseNum = pick([1, 2]);
      const baseDen = pick([2, 3, 4]);
      const mult = pick([2, 3]);
      const eqNum = baseNum * mult;
      const eqDen = baseDen * mult;
      const ans = `${eqNum}/${eqDen}`;
      return makeQuestion(
        4,
        'Equivalent Fractions',
        `g4-feq-${baseNum}-${baseDen}-${mult}`,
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
        `Multiply both numerator and denominator of ${baseNum}/${baseDen} by ${mult}: (${baseNum}×${mult})/(${baseDen}×${mult}) = ${ans}.`
      );
    }
  }

  if (kind === 3) {
    // Easy decimals introduction (no tricky carries)
    const tenths1 = randInt(1, 4);
    const tenths2 = randInt(1, 4);
    const a = Number((randInt(1, 4) + tenths1 / 10).toFixed(1));
    const b = Number((randInt(1, 3) + tenths2 / 10).toFixed(1));
    const sum = Number((a + b).toFixed(1));
    return makeQuestion(
      4,
      'Decimals Introduction',
      `g4-dec-${a}-${b}`,
      `What is ${a.toFixed(1)} + ${b.toFixed(1)}?`,
      sum.toFixed(1),
      buildOptions(
        sum.toFixed(1),
        [
          (sum + 0.1).toFixed(1),
          (sum - 0.1).toFixed(1),
          (sum + 1.0).toFixed(1),
          (a + b + 0.2).toFixed(1),
        ],
        () => (randInt(20, 90) / 10).toFixed(1)
      ),
      `Line up the decimal points and add tenths then ones: ${a.toFixed(1)} + ${b.toFixed(1)} = ${sum.toFixed(1)}.`
    );
  }

  if (kind === 4) {
    // Factors and multiples (smaller friendly numbers)
    if (Math.random() < 0.5) {
      const target = pick([12, 16, 18, 20, 24, 30]);
      const factors: number[] = [];
      for (let i = 2; i < target; i++) {
        if (target % i === 0) factors.push(i);
      }
      const correctFactor = pick(factors);
      const nonFactors = [5, 7, 11, 13, 17, 19].filter((n) => target % n !== 0);
      return makeQuestion(
        4,
        'Factors & Multiples',
        `g4-fac-${target}-${correctFactor}`,
        `Which of these numbers is a factor of ${target}?`,
        String(correctFactor),
        buildOptions(
          String(correctFactor),
          nonFactors.slice(0, 4).map(String),
          () => String(randInt(5, 19))
        ),
        `${correctFactor} divides evenly into ${target} (${target} ÷ ${correctFactor} = ${target / correctFactor}), so ${correctFactor} is a factor.`
      );
    } else {
      const base = pick([3, 4, 5, 6, 10]);
      const mult = randInt(2, 6);
      const ans = base * mult;
      return makeQuestion(
        4,
        'Factors & Multiples',
        `g4-mult-${base}-${ans}`,
        `Which of these numbers is a multiple of ${base}?`,
        String(ans),
        buildOptions(
          String(ans),
          [String(ans + 1), String(ans + 2), String(ans - 1), String(ans + 3)].filter(
            (n) => Number(n) % base !== 0
          ),
          () => String(randInt(10, 65))
        ),
        `${ans} = ${base} × ${mult}, so ${ans} is a multiple of ${base}.`
      );
    }
  }

  // Area & geometry (smaller friendly sides)
  if (Math.random() < 0.65) {
    const w = randInt(3, 9);
    const h = randInt(2, 7);
    const area = w * h;
    return makeQuestion(
      4,
      'Area & Geometry',
      `g4-area-${w}-${h}`,
      `Calculate the area of this spacecraft cargo bay.`,
      `${area} sq m`,
      buildOptions(
        `${area} sq m`,
        [`${2 * (w + h)} sq m`, `${w + h} sq m`, `${area + w} sq m`],
        () => `${randInt(10, 70)} sq m`
      ),
      `Area of a rectangle = length × width = ${w} × ${h} = ${area} square meters.`,
      { type: 'rectangle_dimensions', width: w, height: h, unit: 'm', highlight: 'area' }
    );
  } else {
    const anglePick = pick([
      { deg: 45, type: 'Acute angle' },
      { deg: 90, type: 'Right angle' },
      { deg: 130, type: 'Obtuse angle' },
    ]);
    return makeQuestion(
      4,
      'Geometry Angles',
      `g4-angle-${anglePick.deg}`,
      `An angle measures ${anglePick.deg}°. What kind of angle is this?`,
      anglePick.type,
      buildOptions(
        anglePick.type,
        ['Acute angle', 'Right angle', 'Obtuse angle', 'Straight angle'],
        () => 'Reflex angle'
      ),
      `Angles less than 90° are acute, exactly 90° are right, and between 90° and 180° are obtuse. ${anglePick.deg}° is an ${anglePick.type.toLowerCase()}.`,
      { type: 'angle', degrees: anglePick.deg, label: `${anglePick.deg}°` }
    );
  }
}

// ============================================================================
// GRADE 5: Fractions & mixed numbers, decimals, %, long mult/div, geometry, word problems
// ============================================================================
function generateGrade5(): MathQuestion {
  const kind = randInt(1, 6);

  if (kind === 1) {
    // Easy fractions
    const pairs: Array<[number, number, number, number]> = [
      [1, 2, 1, 4],
      [1, 3, 1, 6],
      [2, 3, 1, 6],
      [1, 4, 1, 4],
      [1, 5, 2, 5],
      [1, 2, 1, 6],
    ];
    const [n1, d1, n2, d2] = pick(pairs);
    const num = n1 * d2 + n2 * d1;
    const den = d1 * d2;
    const ans = formatFraction(num, den);
    return makeQuestion(
      5,
      'Fractions',
      `g5-frac-${n1}/${d1}+${n2}/${d2}`,
      `Compute and simplify: ${n1}/${d1} + ${n2}/${d2} = ?`,
      ans,
      buildOptions(
        ans,
        [
          `${n1 + n2}/${d1 + d2}`,
          formatFraction(num + 1, den),
          formatFraction(Math.max(1, num - 1), den),
        ],
        () => `${randInt(1, 5)}/${pick([4, 6, 8, 10])}`
      ),
      `Find a common denominator (${den}): ${n1}/${d1} + ${n2}/${d2} = ${n1 * d2}/${den} + ${n2 * d1}/${den} = ${num}/${den} = ${ans}.`,
      undefined,
      'hard'
    );
  }

  if (kind === 2) {
    // Friendly decimals
    const a = pick([2, 4, 6, 8, 10, 12]);
    const b = pick([0.5, 1.5, 2.5]);
    const prod = Number((a * b).toFixed(1));
    const ans = String(prod);
    return makeQuestion(
      5,
      'Decimals',
      `g5-dec-mul-${a}-${b}`,
      `Multiply: ${a} × ${b} = ?`,
      ans,
      buildOptions(
        ans,
        [
          String(Number((prod * 2).toFixed(1))),
          String(Number((prod + 1).toFixed(1))),
          String(Number((a + b).toFixed(1))),
        ],
        () => String(randInt(3, 30))
      ),
      `${a} × ${b} = ${ans}.`,
      undefined,
      'hard'
    );
  }

  if (kind === 3) {
    // Friendly percentages
    const pct = pick([10, 25, 50]);
    const whole = pick([20, 40, 60, 80, 100]);
    const ans = (pct / 100) * whole;
    return makeQuestion(
      5,
      'Percentages',
      `g5-pct-${pct}-${whole}`,
      `What is ${pct}% of ${whole}?`,
      String(ans),
      numericOptions(ans, false, 5),
      `${pct}% means ${pct}/100. (${pct}/100) × ${whole} = ${ans}.`,
      undefined,
      pct === 25 ? 'hard' : 'standard'
    );
  }

  if (kind === 4) {
    // Friendly multi-digit multiplication & division
    if (Math.random() < 0.5) {
      const a = randInt(12, 35);
      const b = pick([10, 11, 12, 20]);
      const ans = a * b;
      return makeQuestion(
        5,
        'Multiplication',
        `g5-lmul-${a}-${b}`,
        `Calculate: ${a} × ${b} = ?`,
        String(ans),
        numericOptions(ans, false, 10),
        `Multiply ${a} × ${b} = ${ans}.`,
        undefined,
        'hard'
      );
    } else {
      const divisor = pick([4, 5, 6, 10, 12]);
      const quotient = randInt(10, 22);
      const dividend = divisor * quotient;
      return makeQuestion(
        5,
        'Division',
        `g5-ldiv-${dividend}-${divisor}`,
        `Calculate: ${dividend} ÷ ${divisor} = ?`,
        String(quotient),
        numericOptions(quotient, false, 2),
        `${divisor} × ${quotient} = ${dividend}, so ${dividend} ÷ ${divisor} = ${quotient}.`,
        undefined,
        'hard'
      );
    }
  }

  if (kind === 5) {
    // Geometry: Small Volume or friendly Triangle angles
    if (Math.random() < 0.5) {
      const l = randInt(2, 5);
      const w = randInt(2, 4);
      const h = randInt(2, 4);
      const vol = l * w * h;
      return makeQuestion(
        5,
        'Geometry (Volume)',
        `g5-vol-${l}-${w}-${h}`,
        `A space supply crate is ${l} m long, ${w} m wide, and ${h} m tall. What is its volume?`,
        `${vol} cubic m`,
        buildOptions(
          `${vol} cubic m`,
          [`${l + w + h} cubic m`, `${l * w + h} cubic m`, `${vol + 4} cubic m`],
          () => `${randInt(10, 80)} cubic m`
        ),
        `Volume = length × width × height = ${l} × ${w} × ${h} = ${vol} cubic meters.`,
        undefined,
        'hard'
      );
    } else {
      const a1 = pick([40, 50, 60, 70]);
      const a2 = pick([40, 50, 60, 70]);
      const a3 = 180 - a1 - a2;
      return makeQuestion(
        5,
        'Geometry (Triangles)',
        `g5-tri-${a1}-${a2}`,
        `Two angles inside a triangle measure ${a1}° and ${a2}°. What is the third angle?`,
        `${a3}°`,
        buildOptions(
          `${a3}°`,
          [`${a3 + 10}°`, `${Math.max(10, a3 - 10)}°`, `${a1 + a2}°`],
          () => `${pick([30, 40, 50, 60, 70, 80, 90])}°`
        ),
        `All three angles in a triangle always add up to 180°. 180° - (${a1}° + ${a2}°) = ${a3}°.`,
        { type: 'shape', shape: 'triangle', color: '#F59E0B' },
        'hard'
      );
    }
  }

  // Easy word problems
  const perPack = pick([4, 5, 6, 10]);
  const packs = randInt(3, 6);
  const used = randInt(2, 8);
  const remaining = perPack * packs - used;
  return makeQuestion(
    5,
    'Word Problems',
    `g5-wp-${packs}-${perPack}-${used}`,
    `Astronauts packed ${packs} boxes with ${perPack} energy bars each. After eating ${used} bars on the trip, how many bars are left?`,
    String(remaining),
    numericOptions(remaining, false, 2),
    `First multiply ${packs} × ${perPack} = ${packs * perPack} bars, then subtract ${used} used bars: ${packs * perPack} - ${used} = ${remaining}.`,
    undefined,
    'hard'
  );
}

// ============================================================================
// GRADE 6: Fraction ops, decimals & %, ratios, integers, algebra, geometry, multi-step
// ============================================================================
function generateGrade6(): MathQuestion {
  const kind = randInt(1, 7);

  if (kind === 1) {
    // Easy fractions operations
    const n1 = randInt(1, 2);
    const d1 = pick([2, 3, 4]);
    const n2 = 1;
    const d2 = pick([2, 3, 4]);
    if (Math.random() < 0.6) {
      const ans = formatFraction(n1 * n2, d1 * d2);
      return makeQuestion(
        6,
        'Fraction Multiplication',
        `g6-fmul-${n1}/${d1}*${n2}/${d2}`,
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
        'hard'
      );
    } else {
      const ans = formatFraction(n1 * d2, d1 * n2);
      return makeQuestion(
        6,
        'Fraction Division',
        `g6-fdiv-${n1}/${d1}/${n2}/${d2}`,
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
  }

  if (kind === 2) {
    // Friendly decimals & percentages (space fuel — no money)
    const totalLiters = pick([20, 40, 50, 80, 100]);
    const usedPct = pick([10, 20, 25, 50]);
    const usedLiters = (totalLiters * usedPct) / 100;
    const remainingLiters = totalLiters - usedLiters;
    return makeQuestion(
      6,
      'Decimals & Percentages',
      `g6-pct-${totalLiters}-${usedPct}`,
      `A spacecraft tank holds ${totalLiters} liters of fuel and uses ${usedPct}% during launch. How many liters of fuel remain?`,
      `${remainingLiters} L`,
      buildOptions(
        `${remainingLiters} L`,
        [
          `${usedLiters} L`,
          `${remainingLiters + 10} L`,
          `${Math.max(5, totalLiters - usedPct)} L`,
        ],
        () => `${randInt(10, 90)} L`
      ),
      `${usedPct}% of ${totalLiters} L is ${usedLiters} L used. Subtract: ${totalLiters} - ${usedLiters} = ${remainingLiters} L.`,
      undefined,
      'hard'
    );
  }

  if (kind === 3) {
    // Easy Ratios
    const ratioA = randInt(1, 3);
    const ratioB = randInt(2, 4);
    const scale = randInt(2, 4);
    const givenA = ratioA * scale;
    const ansB = ratioB * scale;
    return makeQuestion(
      6,
      'Ratios',
      `g6-rat-${ratioA}:${ratioB}-${scale}`,
      `Spacecraft fuel uses oxygen and hydrogen in a ratio of ${ratioA} : ${ratioB}. If you use ${givenA} liters of oxygen, how many liters of hydrogen do you need?`,
      String(ansB),
      numericOptions(ansB, false, ratioB),
      `Since ${ratioA} × ${scale} = ${givenA}, multiply the hydrogen part by ${scale}: ${ratioB} × ${scale} = ${ansB} liters.`,
      undefined,
      'hard'
    );
  }

  if (kind === 4) {
    // Easy Integers
    const a = randInt(-8, -1);
    const b = randInt(2, 12);
    if (Math.random() < 0.5) {
      const sum = a + b;
      return makeQuestion(
        6,
        'Integers',
        `g6-int-add-${a}-${b}`,
        `Evaluate: ${a} + ${b} = ?`,
        String(sum),
        numericOptions(sum, true, 1),
        `Start at ${a} on the number line and move ${b} units to the right to reach ${sum}.`
      );
    } else {
      const c = randInt(-6, -2);
      const prod = a * c;
      return makeQuestion(
        6,
        'Integers',
        `g6-int-mul-${a}-${c}`,
        `Evaluate: (${a}) × (${c}) = ?`,
        String(prod),
        numericOptions(prod, true, 2),
        `Multiplying two negative numbers gives a positive number: (${a}) × (${c}) = ${prod}.`
      );
    }
  }

  if (kind === 5) {
    // Easy Basic Algebra
    const coef = randInt(2, 4);
    const x = randInt(2, 8);
    const constant = randInt(1, 8);
    const rhs = coef * x + constant;
    return makeQuestion(
      6,
      'Basic Algebra',
      `g6-alg-${coef}x+${constant}=${rhs}`,
      `Solve for x: ${coef}x + ${constant} = ${rhs}`,
      `x = ${x}`,
      buildOptions(
        `x = ${x}`,
        [`x = ${x + 2}`, `x = ${Math.max(1, x - 2)}`, `x = ${x + 1}`],
        () => `x = ${randInt(1, 12)}`
      ),
      `Subtract ${constant} from both sides: ${coef}x = ${rhs - constant}. Then divide by ${coef}: x = ${x}.`,
      undefined,
      'hard'
    );
  }

  if (kind === 6) {
    // Geometry (Triangle area)
    const base = randInt(2, 6) * 2;
    const height = randInt(2, 6);
    const area = (base * height) / 2;
    return makeQuestion(
      6,
      'Geometry',
      `g6-geom-tri-${base}-${height}`,
      `A triangular solar wing has a base of ${base} m and a height of ${height} m. What is its area?`,
      `${area} sq m`,
      buildOptions(
        `${area} sq m`,
        [`${base * height} sq m`, `${base + height} sq m`, `${area + 4} sq m`],
        () => `${randInt(6, 40)} sq m`
      ),
      `Area of a triangle = ½ × base × height = ½ × ${base} × ${height} = ${area} sq m.`,
      { type: 'shape', shape: 'triangle', color: '#38BDF8' },
      'hard'
    );
  }

  // Easy multi-step word problems
  const speed = pick([100, 200, 300]);
  const hours = randInt(2, 4);
  const bonusKm = pick([50, 100]);
  const total = speed * hours + bonusKm;
  return makeQuestion(
    6,
    'Multi-Step Word Problem',
    `g6-wp-${speed}-${hours}-${bonusKm}`,
    `A shuttle flies at ${speed} km/h for ${hours} hours, then boosts an extra ${bonusKm} km to enter orbit. What is the total distance traveled?`,
    `${total.toLocaleString()} km`,
    buildOptions(
      `${total.toLocaleString()} km`,
      [
        `${(speed * hours).toLocaleString()} km`,
        `${(speed + hours + bonusKm).toLocaleString()} km`,
        `${(total + 100).toLocaleString()} km`,
      ],
      () => `${randInt(3, 15) * 100} km`
    ),
    `Multiply speed × time: ${speed} × ${hours} = ${speed * hours} km. Add the extra ${bonusKm} km to get ${total.toLocaleString()} km.`,
    undefined,
    'hard'
  );
}

// ============================================================================
// Public Question Generator with Anti-Repeat Window
// ============================================================================
export function generateMathQuestion(
  grade: GradeLevel,
  recentFingerprints: string[]
): MathQuestion {
  const recentSet = new Set(recentFingerprints.slice(-30));
  for (let attempt = 0; attempt < 20; attempt++) {
    let q: MathQuestion;
    switch (grade) {
      case 1:
        q = generateGrade1();
        break;
      case 2:
        q = generateGrade2();
        break;
      case 3:
        q = generateGrade3();
        break;
      case 4:
        q = generateGrade4();
        break;
      case 5:
        q = generateGrade5();
        break;
      case 6:
      default:
        q = generateGrade6();
        break;
    }
    if (!recentSet.has(q.fingerprint)) {
      return q;
    }
  }
  // Fallback if cache saturated
  switch (grade) {
    case 1:
      return generateGrade1();
    case 2:
      return generateGrade2();
    case 3:
      return generateGrade3();
    case 4:
      return generateGrade4();
    case 5:
      return generateGrade5();
    case 6:
    default:
      return generateGrade6();
  }
}
