declare module 'webvtt-parser' {
  interface WebVTTEntityMap {
    '&amp': '&'
    '&lt': '<'
    '&gt': '>'
    '&lrm': '\u200e'
    '&rlm': '\u200f'
    '&nbsp': '\u00A0'
  }

  interface WebVTTCueSettings {
    direction: 'horizontal' | 'vertical'
    snapToLines: boolean
    linePosition: 'auto' | number
    lineAlign: 'start' | 'center' | 'end'
    textPosition: 'auto' | number
    positionAlign: 'auto' | 'line-left' | 'center' | 'line-right'
    size: number
    alignment: 'start' | 'center' | 'end' | 'left' | 'right'
  }

  interface WebVTTCue {
    id: string
    startTime: number
    endTime: number
    pauseOnExit: boolean
    direction: 'horizontal' | 'vertical'
    snapToLines: boolean
    linePosition: 'auto' | number
    lineAlign: 'start' | 'center' | 'end'
    textPosition: 'auto' | number
    positionAlign: 'auto' | 'line-left' | 'center' | 'line-right'
    size: number
    alignment: 'start' | 'center' | 'end' | 'left' | 'right'
    text: string
    tree: WebVTTTreeNode | null
    nonSerializable?: boolean
  }

  interface WebVTTTreeNode {
    type: 'text' | 'object' | 'timestamp'
    value?: string
    classes?: string[]
    children?: WebVTTTreeNode[]
    parent?: WebVTTTreeNode
  }

  interface WebVTTCueTextParserOptions {
    mode: 'metadata' | 'chapters'
    entities: WebVTTEntityMap
  }

  declare class WebVTTParser {
    constructor(entities?: WebVTTEntityMap)
    parse(input: string, mode?: 'metadata' | 'chapters'): WebVTTParseResult
  }

  declare class WebVTTCueTimingsAndSettingsParser {
    constructor(line: string, errorHandler: (message: string, col: number) => void)
    parse(cue: WebVTTCue, previousCueStart: number): boolean
    parseTimestamp(): number | undefined
  }

  declare class WebVTTCueTextParser {
    constructor(
      line: string,
      errorHandler: (message: string, col: number) => void,
      options: WebVTTCueTextParserOptions
    )
    parse(cueStart: number, cueEnd: number): WebVTTTreeNode
  }

  declare class WebVTTSerializer {
    serialize(cues: WebVTTCue[], styles?: string[]): string
  }

  interface WebVTTParseResult {
    cues: WebVTTCue[]
    errors: { message: string; line: number; col: number }[]
    time: number
    styles: string[]
  }

  declare function exportify(object: any): void

  exportify(window)
  exportify(exports)
}
