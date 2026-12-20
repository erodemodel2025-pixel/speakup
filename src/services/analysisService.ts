import { jsPDF } from 'jspdf';
import type { InterviewSession, Mistake, Report, StudentLevel, Turn } from '../types';

const FILLER_PATTERNS = [
  { key: 'um', regex: /\bum\b/gi },
  { key: 'uh', regex: /\buh\b/gi },
  { key: 'like', regex: /\blike\b/gi },
  { key: 'you know', regex: /\byou know\b/gi },
  { key: 'basically', regex: /\bbasically\b/gi },
  { key: 'actually', regex: /\bactually\b/gi },
  { key: 'i mean', regex: /\bi mean\b/gi },
];

export function analyzeAnswerLocally(answer: string, durationSec: number): {
  wpm: number;
  wordCount: number;
  fillerWords: Record<string, number>;
  pauseCount: number;
  quickMistakes: Mistake[];
} {
  const clean = answer.trim();
  const words = clean ? clean.split(/\s+/) : [];
  const wordCount = words.length;
  const mins = Math.max(durationSec / 60, 0.08);
  const wpm = Math.min(260, Math.round(wordCount / mins));

  const fillerWords: Record<string, number> = {};
  for (const p of FILLER_PATTERNS) {
    const matches = clean.match(p.regex);
    if (matches && matches.length > 0) {
      fillerWords[p.key] = matches.length;
    }
  }

  const pauseCount = (clean.match(/[.…]+|,\s*,/g) || []).length;
  const quickMistakes: Mistake[] = [];

  if (/\bmyself\s+[A-Z]/i.test(clean)) {
    quickMistakes.push({
      original: 'Myself ...',
      corrected: 'I am ...',
      explanation: 'Avoid starting an introduction with "Myself"; use "I am".',
      type: 'grammar',
      questionIndex: 0,
    });
  }
  if (/\breturn back\b/i.test(clean)) {
    quickMistakes.push({
      original: 'return back',
      corrected: 'return',
      explanation: '"Return" already carries the meaning of "back".',
      type: 'word choice',
      questionIndex: 0,
    });
  }
  if (/\bgood in\b/i.test(clean)) {
    quickMistakes.push({
      original: 'good in',
      corrected: 'good at',
      explanation: 'Use "good at" when naming a skill or subject.',
      type: 'preposition',
      questionIndex: 0,
    });
  }
  if (/\blesses?\b|\bless students\b|\bless people\b/i.test(clean)) {
    quickMistakes.push({
      original: 'less students / less people',
      corrected: 'fewer students / fewer people',
      explanation: 'Use "fewer" for countable things.',
      type: 'word choice',
      questionIndex: 0,
    });
  }
  if (/\b(i am living|i am working|i am studying)\b.{0,24}\bsince\b/i.test(clean)) {
    quickMistakes.push({
      original: 'am living ... since',
      corrected: 'have been living ... since',
      explanation: 'With "since", use present perfect continuous.',
      type: 'tense',
      questionIndex: 0,
    });
  }

  return { wpm, wordCount, fillerWords, pauseCount, quickMistakes };
}

export function buildLocalReport(
  interview: InterviewSession,
  level: StudentLevel | null,
  goal: string | null,
  buddyName: string,
): Omit<Report, 'id' | 'createdAt' | 'sharedWithTeacher'> {
  const turns: Turn[] = interview.turns;
  const totalWords = turns.reduce((acc, t) => acc + (t.answer.trim() ? t.answer.trim().split(/\s+/).length : 0), 0);
  const avgAnswerWords = turns.length > 0 ? Math.round(totalWords / turns.length) : 0;
  const avgWpm =
    turns.length > 0
      ? Math.round(turns.reduce((acc, t) => acc + (t.wpm || 105), 0) / turns.length)
      : 0;
  const pauses = turns.reduce((acc, t) => acc + (t.pauseCount || 0), 0);

  const fillerWords: Record<string, number> = {};
  let totalFillers = 0;
  for (const t of turns) {
    for (const [k, v] of Object.entries(t.fillerWords || {})) {
      fillerWords[k] = (fillerWords[k] || 0) + v;
      totalFillers += v;
    }
  }

  // Merge incremental AI mistakes + local quick mistakes
  const mistakes: Mistake[] = [];
  const seen = new Set<string>();
  for (const t of turns) {
    const evalMistakes = t.evaluation?.mistakes || [];
    for (const m of evalMistakes) {
      const key = `${m.original.toLowerCase()}->${m.corrected.toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        mistakes.push({ ...m, questionIndex: t.questionIndex });
      }
    }
    const local = analyzeAnswerLocally(t.answer, t.durationSec);
    for (const lm of local.quickMistakes) {
      const key = `${lm.original.toLowerCase()}->${lm.corrected.toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        mistakes.push({ ...lm, questionIndex: t.questionIndex });
      }
    }
  }

  const evalScores = turns.map((t) => t.evaluation?.score).filter((s): s is number => typeof s === 'number');
  const baseEval = evalScores.length > 0 ? evalScores.reduce((a, b) => a + b, 0) / evalScores.length : 7.0;

  const uniqueWords = new Set(
    turns
      .map((t) => t.answer.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/))
      .flat()
      .filter((w) => w.length > 2),
  );
  const vocabRatio = totalWords > 0 ? uniqueWords.size / totalWords : 0.5;

  const idealMin = level === 'junior' ? 85 : 110;
  const idealMax = level === 'junior' ? 135 : 155;
  const wpmPenalty = avgWpm < idealMin ? 0.8 : avgWpm > idealMax ? 0.7 : 0;

  const grammar = clamp(Math.round((baseEval - Math.min(2.2, mistakes.length * 0.35)) * 10) / 10, 3, 10);
  const vocabulary = clamp(Math.round((5.8 + vocabRatio * 4.2) * 10) / 10, 4, 10);
  const fluency = clamp(Math.round((8.4 - wpmPenalty - Math.min(2.5, totalFillers * 0.25)) * 10) / 10, 3.5, 10);
  const clarity = clamp(Math.round((baseEval + 0.3 - Math.min(1.5, pauses * 0.15)) * 10) / 10, 4, 10);
  const confidence = clamp(
    Math.round((avgAnswerWords >= 22 ? 7.8 : avgAnswerWords >= 12 ? 6.9 : 5.8) * 10) / 10,
    4,
    10,
  );
  const structure = clamp(Math.round((baseEval + (avgAnswerWords >= 25 ? 0.4 : -0.4)) * 10) / 10, 4, 10);
  const timeManagement = clamp(
    Math.round((avgAnswerWords >= 18 && avgAnswerWords <= 95 ? 8.2 : 6.6) * 10) / 10,
    4,
    10,
  );

  let bodyLanguage: number | null = null;
  if (interview.cameraUsed && interview.cameraNotes.length > 0) {
    const goodCount = interview.cameraNotes.filter(
      (n) => /good|strong|steady|clear/i.test(`${n.eyeContact} ${n.posture}`),
    ).length;
    bodyLanguage = clamp(Math.round((6.0 + (goodCount / interview.cameraNotes.length) * 3.5) * 10) / 10, 5, 10);
  } else if (interview.cameraUsed) {
    bodyLanguage = 7.4;
  }

  const scoreList = [grammar, vocabulary, fluency, clarity, confidence, structure, timeManagement];
  if (bodyLanguage !== null) scoreList.push(bodyLanguage);
  const overallScore = Math.round((scoreList.reduce((a, b) => a + b, 0) / scoreList.length) * 10);

  const strengths: string[] = [];
  if (confidence >= 7.5) strengths.push('Calm, steady answer length across questions.');
  if (vocabulary >= 7.5) strengths.push('Good variety of everyday and academic vocabulary.');
  if (totalFillers <= 2) strengths.push('Very few filler words — speech sounded crisp.');
  if (strengths.length === 0) strengths.push('Completed the full interview ritual calmly.');

  const weaknesses: string[] = [];
  if (mistakes.length >= 2) weaknesses.push('A few grammar and word-choice habits to polish.');
  if (totalFillers >= 4) weaknesses.push(`Used ${totalFillers} filler words — try short silent pauses.`);
  if (avgAnswerWords < 18) weaknesses.push('Answers can include one short example for depth.');
  if (weaknesses.length === 0) weaknesses.push('Keep sharpening concise opening lines.');

  const tips = [
    {
      title: 'Lead with one clear line',
      detail: 'Start every answer with your main point before sharing details.',
      exercise: 'Answer "Why this goal?" in one crisp sentence under 15 words.',
    },
    {
      title: 'Replace fillers with pauses',
      detail: 'A one-second calm breath sounds far more confident than "um" or "actually".',
      exercise: 'Speak about your favourite hobby for 30 seconds pausing at commas.',
    },
    {
      title: 'Add one concrete example',
      detail: 'Short real stories make judges remember your answer.',
      exercise: 'Turn one general claim into: Situation → Action → Result.',
    },
    {
      title: 'Polish your top mistake',
      detail: 'Fixing two recurring grammar habits raises clarity quickly.',
      exercise: 'Open "Fix My Mistakes" and correct every flagged sentence aloud.',
    },
    {
      title: 'Pace for the room',
      detail: `Aim near ${idealMin}–${idealMax} words per minute so every word lands cleanly.`,
      exercise: 'Re-read your introduction aloud at a measured, steady speed.',
    },
  ];

  const modelAnswers = turns.map((t) => ({
    question: t.question,
    userAnswer: t.answer,
    answer:
      t.evaluation?.modelAnswer ||
      `To answer clearly, open with a direct headline, explain one reason, and close with a brief example relevant to ${goal || 'your goal'}.`,
    score: t.evaluation?.score ?? Math.round(baseEval * 10) / 10,
  }));

  const coachSummary = `${buddyName} says: Great effort finishing this mock interview! You kept a steady pace (${avgWpm} WPM) across ${turns.length} question${turns.length === 1 ? '' : 's'} with ${strengths[0].toLowerCase()} Next time, focus on ${weaknesses[0].toLowerCase()} Practice your flagged corrections in the grammar session tomorrow to lock in lasting improvement.`;

  return {
    interviewId: interview.id,
    userId: interview.userId,
    overallScore,
    scores: {
      grammar,
      vocabulary,
      fluency,
      clarity,
      confidence,
      structure,
      bodyLanguage,
      timeManagement,
    },
    mistakes,
    fillerWords,
    wpm: avgWpm,
    pauses,
    avgAnswerWords,
    strengths,
    weaknesses,
    tips,
    modelAnswers,
    coachSummary,
    nextPractice: [
      'Complete Fix My Mistakes for this interview.',
      `Take a 5-question ${goal || 'General'} warm-up tomorrow.`,
    ],
    sources: [],
  };
}

export function downloadReportPdf(report: Report, studentName: string, goal: string | null) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 44;
  let y = 52;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('SpeakUp Interview Academy — Report', margin, y);
  y += 24;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(80, 90, 105);
  doc.text(
    `Candidate: ${studentName}  |  Goal: ${goal || 'General'}  |  Date: ${new Date(report.createdAt).toLocaleDateString()}`,
    margin,
    y,
  );
  y += 26;

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(`Overall Score: ${report.overallScore} / 100`, margin, y);
  y += 22;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  const s = report.scores;
  const scoreLine = `Grammar: ${s.grammar}  |  Vocab: ${s.vocabulary}  |  Fluency: ${s.fluency}  |  Clarity: ${s.clarity}  |  Confidence: ${s.confidence}  |  Structure: ${s.structure}`;
  doc.text(scoreLine, margin, y);
  y += 22;
  doc.text(`Pace: ${report.wpm} WPM  |  Avg Answer: ${report.avgAnswerWords} words  |  Pauses: ${report.pauses}`, margin, y);
  y += 28;

  // Coach Summary
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Coach Summary', margin, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  const summaryLines = doc.splitTextToSize(report.coachSummary || 'Keep practising!', 505);
  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 14 + 18;

  // Mistakes
  if (report.mistakes.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Corrections to Practise', margin, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    for (const m of report.mistakes.slice(0, 6)) {
      if (y > 750) {
        doc.addPage();
        y = 50;
      }
      const line = `• "${m.original}" → "${m.corrected}" (${m.type}): ${m.explanation}`;
      const wrapped = doc.splitTextToSize(line, 505);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 13 + 6;
    }
    y += 10;
  }

  // Tips
  if (y > 680) {
    doc.addPage();
    y = 50;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('5 Improvement Tips', margin, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  report.tips.slice(0, 5).forEach((t, i) => {
    if (y > 760) {
      doc.addPage();
      y = 50;
    }
    const wrapped = doc.splitTextToSize(`${i + 1}. ${t.title} — ${t.detail} Exercise: ${t.exercise}`, 505);
    doc.text(wrapped, margin, y);
    y += wrapped.length * 13 + 6;
  });

  doc.save(`speakup-report-${studentName.toLowerCase().replace(/\s+/g, '-')}.pdf`);
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}
