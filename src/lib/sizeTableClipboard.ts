export type PasteDelimiterMode =
  | 'auto'
  | 'tab'
  | 'pipe'
  | 'semicolon'
  | 'comma'
  | 'spaces2'
  | 'space'

export interface ParsedTabularResult {
  rows: string[][]
  detectedDelimiter: Exclude<PasteDelimiterMode, 'auto'> | 'single'
}

const MARKDOWN_SEPARATOR_RE = /^[\s|:\-]+$/

function isMarkdownDividerLine(line: string): boolean {
  const trimmed = line.trim()
  if (!trimmed) return false
  if (!trimmed.includes('-') && !trimmed.includes('=')) return false
  return MARKDOWN_SEPARATOR_RE.test(trimmed) || /^\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/.test(trimmed)
}

function splitPipeLine(line: string): string[] {
  let working = line.trim()
  if (working.startsWith('|')) working = working.slice(1)
  if (working.endsWith('|')) working = working.slice(0, -1)
  return working.split('|').map((cell) => cell.trim())
}

/**
 * Kiểm tra xem văn bản dán trực tiếp vào ô input có nên kích hoạt dán đa ô / đa dòng hay không.
 * Tránh cắt nhầm nội dung đơn ô có dấu cách đơn (VD: "150 - 160") hoặc dấu phẩy (VD: "S (5), M (5)").
 */
export function isMultiCellOrMultiLinePaste(rawText: string): boolean {
  if (!rawText) return false
  const lines = rawText
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0)

  if (lines.length > 1) return true
  if (lines.length === 0) return false

  const single = lines[0]
  return single.includes('\t') || single.includes('|') || single.includes(';') || /\s{2,}/.test(single)
}

/**
 * Phân tích chuỗi text (từ Excel, Google Sheets, Zalo, Word, CSV...) thành mảng 2 chiều theo dòng & cột.
 */
export function parseTabularText(
  rawText: string,
  mode: PasteDelimiterMode = 'auto',
  options?: { allowSingleLineComma?: boolean }
): ParsedTabularResult {
  const normalizedLines = rawText
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0)

  if (normalizedLines.length === 0) {
    return { rows: [], detectedDelimiter: 'single' }
  }

  let effectiveMode: Exclude<PasteDelimiterMode, 'auto'> | 'single' = 'single'

  if (mode !== 'auto') {
    effectiveMode = mode
  } else if (normalizedLines.some((l) => l.includes('\t'))) {
    effectiveMode = 'tab'
  } else if (normalizedLines.some((l) => l.includes('|'))) {
    effectiveMode = 'pipe'
  } else if (normalizedLines.some((l) => l.includes(';'))) {
    effectiveMode = 'semicolon'
  } else if (normalizedLines.some((l) => /\s{2,}/.test(l.trim()))) {
    effectiveMode = 'spaces2'
  } else {
    const commaCounts = normalizedLines.map((l) => (l.match(/,/g) || []).length)
    const allHaveComma = commaCounts.every((c) => c >= 1)
    const consistentMultiLineComma =
      normalizedLines.length > 1 &&
      allHaveComma &&
      commaCounts.every((c) => c === commaCounts[0])

    if (consistentMultiLineComma || (options?.allowSingleLineComma && normalizedLines.length === 1 && commaCounts[0] >= 1)) {
      effectiveMode = 'comma'
    } else {
      effectiveMode = 'single'
    }
  }

  const parsedRows: string[][] = []
  for (const line of normalizedLines) {
    if (effectiveMode === 'pipe' && isMarkdownDividerLine(line)) {
      continue
    }

    let cells: string[]
    switch (effectiveMode) {
      case 'tab':
        cells = line.split('\t').map((c) => c.trim())
        break
      case 'pipe':
        cells = splitPipeLine(line)
        break
      case 'semicolon':
        cells = line.split(';').map((c) => c.trim())
        break
      case 'comma':
        cells = line.split(',').map((c) => c.trim())
        break
      case 'spaces2':
        cells = line.trim().split(/\s{2,}/).map((c) => c.trim())
        break
      case 'space':
        cells = line.trim().split(/\s+/).map((c) => c.trim())
        break
      case 'single':
      default:
        cells = [line.trim()]
        break
    }

    if (cells.some((c) => c.length > 0)) {
      parsedRows.push(cells)
    }
  }

  return {
    rows: parsedRows,
    detectedDelimiter: effectiveMode,
  }
}

export function formatRowForCopy(cells: string[]): string {
  return cells.map((c) => String(c ?? '').trim()).join('\t')
}

export function formatRowsForCopy(rows: string[][]): string {
  return rows.map(formatRowForCopy).join('\n')
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.left = '-9999px'
    textarea.style.top = '-9999px'
    document.body.appendChild(textarea)
    textarea.focus()
    textarea.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    return ok
  } catch {
    return false
  }
}

export async function readTextFromClipboard(): Promise<string | null> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
      const text = await navigator.clipboard.readText()
      return text
    }
  } catch {
    // Clipboard permission denied or unsupported
  }
  return null
}
