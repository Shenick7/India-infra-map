import { MORE_FREE_TOOLS } from '../lib/sisterLinks'

/** Closed-by-default list of the maker's other free tools. Plain links, same wording as the static footer. */
export function MoreFreeTools() {
  return (
    <details className="more-free-tools">
      <summary>More free tools from us</summary>
      <nav aria-label="More free tools from us">
        <ul>
          {MORE_FREE_TOOLS.map((tool) => (
            <li key={tool.href}>
              <a href={tool.href}>{tool.name}</a> — {tool.blurb}
            </li>
          ))}
        </ul>
      </nav>
    </details>
  )
}
