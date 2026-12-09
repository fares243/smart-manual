// One-off: remove import artefacts (TestSec + bare cover page) and renumber sections.
import fs from 'fs'
const DB = new URL('../db.json', import.meta.url)
const j = JSON.parse(fs.readFileSync(DB, 'utf8'))
const manual = j.manuals[0]

const drop = j.sections.filter(s =>
  s.manualId === manual.id && (
    /^testsec$/i.test(s.title.trim()) ||
    (s.content || '').trim().length < 120
  )
)
const dropIds = new Set(drop.map(s => s.id))
const quizzes = j.quizzes.filter(q => dropIds.has(q.sectionId))
const quizIds = new Set(quizzes.map(q => q.id))
const questions = j.questions.filter(q => quizIds.has(q.quizId))
const questionIds = new Set(questions.map(q => q.id))

j.sections = j.sections.filter(s => !dropIds.has(s.id))
j.quizzes = j.quizzes.filter(q => !quizIds.has(q.id))
j.questions = j.questions.filter(q => !questionIds.has(q.id))
j.answerOptions = j.answerOptions.filter(o => !questionIds.has(o.questionId))
j.sectionProgress = j.sectionProgress.filter(p => !dropIds.has(p.sectionId))
j.quizAttempts = j.quizAttempts.filter(a => !quizIds.has(a.quizId))

j.sections
  .filter(s => s.manualId === manual.id)
  .sort((a, b) => a.sectionNumber - b.sectionNumber)
  .forEach((s, i) => { s.sectionNumber = i + 1 })

fs.writeFileSync(DB, JSON.stringify(j, null, 2))
console.log('removed', [...dropIds], 'sections;', 'kept', j.sections.length, 'sections,', j.quizzes.length, 'quizzes')
