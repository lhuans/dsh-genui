/**
 * The GenUI `continueChat` action: hand a card button together with the
 * card's current state back to the composer. Both render paths — the shadowed
 * assistant bubble and the official Markdown fence layer — install this one.
 */
import type { ICustomAction } from '@opentiny/genui-sdk-vue/renderer'

/** Composer capabilities the action needs; without them the button stays inert. */
export interface ContinueChatInput {
  readonly setDraft: (text: string) => void
  readonly submit: () => void
}

/**
 * Build the custom action table a GenUI card executes.
 * @param input - composer write/submit face from the slot's runtime props.
 * @returns the action table, or undefined when the host gave no composer.
 */
export function createContinueActions(input: ContinueChatInput | undefined): Record<string, ICustomAction> | undefined {
  if (input === undefined) return undefined
  return {
    continueChat: {
      name: 'continueChat',
      description: 'Continue the chat with a follow-up user message.',
      // Match GenUI Chat: short button label + card state (formData, …) for the model.
      execute: (params, context) => {
        const message = typeof params === 'object' && params !== null && 'message' in params
          ? String((params as { message: unknown }).message)
          : ''
        if (message.trim().length === 0) return
        let stateJson = '{}'
        try {
          stateJson = JSON.stringify(context?.state ?? {})
        } catch {
          stateJson = '{}'
        }
        input.setDraft(`${message},相关参数为：${stateJson}`)
        input.submit()
      },
    },
  }
}
