/**
 * Official Markdown fence seam: DSH dispatches every code fence to
 * `conversation.chat.markdown.fence` keyed by its language, so a
 * \`\`\`schemaJson block can render as a GenUI card without shadowing the
 * assistant bubble. The layer receives the inner code block as `children` and
 * replaces it; the composer face arrives in the session runtime props.
 */
import { memo, useMemo } from 'react'
import type { ReactNode } from 'react'
import { GenuiVueCard } from './GenuiVueCard.tsx'
import { createContinueActions, type ContinueChatInput } from './continue-actions.ts'
import css from './genui-assistant.module.css'

/**
 * Fence languages this plugin owns. Chat lowercases the info string's language
 * word before dispatching, so the key is `schemajson`, not `schemaJson`.
 */
export const SCHEMA_FENCE_LANGUAGES = ['schemajson', 'schema-json'] as const

/** Props the Chat fence slot delivers to this layer. */
export interface GenuiFenceLayerProps {
  /** Language of the fence being painted (already lowercased). */
  readonly lang?: string | undefined
  /** Fence body without its closing newline. */
  readonly code?: string | undefined
  /** The surrounding document is still streaming. */
  readonly streaming?: boolean | undefined
  /** The plain code block this layer replaces. */
  readonly children?: ReactNode
  /** Composer write/submit face for card actions. */
  readonly inputActions?: ContinueChatInput | undefined
}

/**
 * Render one schemaJson fence as a GenUI card.
 * @param props - fence content, streaming state, fallback block, composer face.
 * @returns the card, or the untouched code block when the fence is empty.
 */
export const GenuiFenceLayer = memo(function GenuiFenceLayer({
  code = '', streaming = false, children, inputActions,
}: GenuiFenceLayerProps) {
  const customActions = useMemo(() => createContinueActions(inputActions), [inputActions])
  if (code.trim().length === 0) return <>{children}</>
  return (
    <GenuiVueCard
      className={css.card}
      content={code}
      generating={streaming}
      isJsonComplete={!streaming}
      customActions={customActions}
    />
  )
})
