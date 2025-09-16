/**
 * @typedef {import('micromark-util-types').Code} Code
 * @typedef {import('micromark-util-types').Construct} Construct
 * @typedef {import('micromark-util-types').State} State
 * @typedef {import('micromark-util-types').TokenizeContext} TokenizeContext
 * @typedef {import('micromark-util-types').Tokenizer} Tokenizer
 */

import {markdownLineEnding} from 'micromark-util-character'
import {codes} from 'micromark-util-symbol'

/**
 * @type {Construct}
 */
export const mathSingleLine = {
  name: 'mathSingleLine',
  tokenize: tokenizeMathSingleLine,
  resolveAll: resolveAllMathSingleLine
}

/**
 * @this {TokenizeContext}
 * @type {Tokenizer}
 */
function tokenizeMathSingleLine(effects, ok, nok) {
  let sizeOpen = 0
  const self = this

  return start

  /**
   * Start of math single line.
   *
   * ```markdown
   * > | $$x = y + 1$$
   *     ^
   * ```
   *
   * @type {State}
   */
  function start(code) {
    // Only process if we're at the start of a line 
    if (self.previous !== null && self.previous !== codes.eof && !markdownLineEnding(self.previous)) {
      return nok(code)
    }

    if (code !== codes.dollarSign) {
      return nok(code)
    }

    effects.enter('mathFlow')
    effects.enter('mathFlowFence')
    effects.enter('mathFlowFenceSequence')
    return sequenceOpen(code)
  }

  /**
   * In opening sequence.
   *
   * ```markdown
   * > | $$x = y + 1$$
   *     ^^
   * ```
   *
   * @type {State}
   */
  function sequenceOpen(code) {
    if (code === codes.dollarSign) {
      effects.consume(code)
      sizeOpen++
      return sequenceOpen
    }

    // Must have exactly 2 dollar signs
    if (sizeOpen !== 2) {
      return nok(code)
    }

    effects.exit('mathFlowFenceSequence')
    effects.exit('mathFlowFence')
    return contentStart(code)
  }

  /**
   * Start of content.
   *
   * ```markdown
   * > | $$x = y + 1$$
   *       ^
   * ```
   *
   * @type {State}
   */
  function contentStart(code) {
    // Check if this looks like single-line math (not starting with line ending)
    if (code === codes.eof || markdownLineEnding(code)) {
      return nok(code)
    }

    effects.enter('mathFlowValue')
    return content(code)
  }

  /**
   * In content.
   *
   * ```markdown
   * > | $$x = y + 1$$
   *       ^^^^^^^^
   * ```
   *
   * @type {State}
   */
  function content(code) {
    if (code === codes.eof || markdownLineEnding(code)) {
      return nok(code)
    }

    if (code === codes.dollarSign) {
      effects.exit('mathFlowValue')
      effects.enter('mathFlowFence')
      effects.enter('mathFlowFenceSequence')
      return sequenceClose(code)
    }

    effects.consume(code)
    return content
  }

  /**
   * In closing sequence.
   *
   * ```markdown
   * > | $$x = y + 1$$
   *                ^^
   * ```
   *
   * @type {State}
   */
  function sequenceClose(code) {
    if (code === codes.dollarSign) {
      effects.consume(code)
      sizeOpen--
      
      if (sizeOpen === 0) {
        effects.exit('mathFlowFenceSequence')
        effects.exit('mathFlowFence')
        effects.exit('mathFlow')
        return ok(code)
      }
      
      return sequenceClose
    }

    // If we don't have a complete closing sequence, treat as regular content
    return nok(code)
  }
}

/**
 * Resolve all math single line.
 *
 * @type {import('micromark-util-types').Resolver}
 */
function resolveAllMathSingleLine(events) {
  // Since we're already using mathFlow tokens, no transformation needed
  return events
}
