/**
 * @vitest-environment jsdom
 */
import { createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { act } from 'react-dom/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../src/client/load-genui-runtime.ts', () => ({
  loadGenuiRuntime: () => Promise.resolve(),
}))

import { GenuiFenceLayer, SCHEMA_FENCE_LANGUAGES } from '../src/client/fence-layer.tsx'
import { createContinueActions } from '../src/client/continue-actions.ts'

const mounted: { root: Root; container: HTMLDivElement }[] = []

afterEach(async () => {
  await act(async () => {
    for (const { root } of mounted) root.unmount()
  })
  for (const { container } of mounted) container.remove()
  mounted.length = 0
})

describe('GenUI Markdown fence layer', () => {
  it('claims the lowercased language Chat dispatches by', () => {
    // Chat cuts the info string at the first unusual character and lowercases it,
    // so a layer registered as "schemaJson" would never be dispatched to.
    expect(SCHEMA_FENCE_LANGUAGES).toContain('schemajson')
    for (const lang of SCHEMA_FENCE_LANGUAGES) expect(lang).toBe(lang.toLowerCase())
  })

  it('replaces the code block with a card', async () => {
    const container = await render({ code: '{"componentName":"Page"}', children: 'raw code' })
    expect(container.textContent).not.toBe('raw code')
    expect(container.querySelector('dsh-genui-card, [data-dsh-genui-card], [data-dsh-genui-card-pending], [data-dsh-genui-card-error]')).not.toBeNull()
  })

  it('keeps the plain code block for an empty fence', async () => {
    const container = await render({ code: '  ', children: 'raw code' })
    expect(container.textContent).toBe('raw code')
  })
})

describe('continueChat action', () => {
  it('is absent without a composer face', () => {
    expect(createContinueActions(undefined)).toBeUndefined()
  })

  it('writes the label and card state, then submits', () => {
    const setDraft = vi.fn()
    const submit = vi.fn()
    const actions = createContinueActions({ setDraft, submit })
    actions?.continueChat?.execute({ message: '确定' }, { state: { amount: 3 } })
    expect(setDraft).toHaveBeenCalledWith('确定,相关参数为：{"amount":3}')
    expect(submit).toHaveBeenCalledTimes(1)
  })

  it('ignores an empty label', () => {
    const setDraft = vi.fn()
    const submit = vi.fn()
    createContinueActions({ setDraft, submit })?.continueChat?.execute({ message: '   ' }, { state: {} })
    expect(setDraft).not.toHaveBeenCalled()
    expect(submit).not.toHaveBeenCalled()
  })

  it('falls back to an empty state when the card state cannot be serialized', () => {
    const setDraft = vi.fn()
    const circular: Record<string, unknown> = {}
    circular.self = circular
    createContinueActions({ setDraft, submit: vi.fn() })?.continueChat?.execute({ message: 'ok' }, { state: circular })
    expect(setDraft).toHaveBeenCalledWith('ok,相关参数为：{}')
  })
})

async function render(props: { code: string; children: string }): Promise<HTMLDivElement> {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  mounted.push({ root, container })
  await act(async () => {
    root.render(createElement(GenuiFenceLayer, props))
  })
  return container
}
