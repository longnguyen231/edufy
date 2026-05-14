/**
 * Replace placeholders like {{ tutorFullName }} in a contract template
 * with actual values from a data object.
 *
 * @param template - HTML string with placeholders
 * @param data - Record of key-value pairs to fill into template
 * @returns string - filled HTML
 */
export function fillTemplate(
  template: string,
  data: Record<string, string | number | null | undefined>
): string {
  let output = template
  for (const key in data) {
    const value = data[key] ?? ""
    const regex = new RegExp(`{{\\s*${key}\\s*}}`, "g")
    output = output.replace(regex, String(value))
  }
  return output
}
