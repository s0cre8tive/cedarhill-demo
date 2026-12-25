/**
 * Puts "Help me write" under a text box in the dashboard (Embark; see components/admin/AiField.tsx).
 * `kind` tells the helper what sort of text it is, so the rewrite keeps the right length and shape.
 */
export const aiHelp = (kind: string, field: string) => ({ afterInput: [{ path: '@/components/admin/AiField#AiField', clientProps: { kind, field } }] })
