// Fills the Nothing-to-do Jar: writes data/jar.json from my Obsidian note, then the slips in data/jar-more.md.
// Usage: node scripts/sync-jar.mjs "<path to the NoThInG tO dO Ideas note>"
import { readFileSync, writeFileSync } from 'node:fs'
import data from '../js/data.js'

export const categoryId = (heading) =>
  heading
    .toLowerCase()
    .replace(/[^a-z]+/g, '-')
    .replace(/^-|-$/g, '')

// Links into the vault mean nothing to a visitor, so a sentence holding one is dropped
const withoutVaultLinks = (text) => {
  if (!text.includes('[[')) return text
  return text
    .split(/(?<=[.!?])\s+(?![^[]*\]\])/) // not inside a link, whose title can hold a full stop
    .filter((sentence) => !sentence.includes('[['))
    .join(' ')
}

export function parseSlips(text) {
  const slips = []
  let category
  for (const rawLine of text.split('\n')) {
    const line = rawLine.replace(/\u00a0/g, ' ').trimEnd()
    const heading = /^#+\s+(.+)$/.exec(line) ?? /^\*\*(.+)\*\*$/.exec(line)
    if (heading) {
      category = categoryId(heading[1])
      if (!Object.hasOwn(data.jar.categories, category)) {
        throw new Error(`Unknown heading "${heading[1]}": add "${category}" to jar.categories in js/data.js`)
      }
      continue
    }
    // Indented bullets are my own notes on the one above, not slips
    const bullet = /^[*-]\s+(.+)$/.exec(line)
    if (!bullet) continue
    if (!category) throw new Error(`"${bullet[1]}" comes before any heading`)
    const slip = withoutVaultLinks(bullet[1])
    if (slip) slips.push({ category, text: slip })
  }
  return slips
}

if (import.meta.main) {
  const [notePath] = process.argv.slice(2)
  if (!notePath) {
    console.error('Usage: node scripts/sync-jar.mjs <note.md>')
    process.exit(1)
  }
  try {
    const mine = parseSlips(readFileSync(notePath, 'utf8'))
    const more = parseSlips(readFileSync(new URL('../data/jar-more.md', import.meta.url), 'utf8'))
    const slips = [...mine, ...more]
    writeFileSync(new URL('../data/jar.json', import.meta.url), JSON.stringify(slips, null, 2) + '\n')
    console.log(`${slips.length} slips: ${mine.length} from the note, ${more.length} more`)
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}
