import { Link } from 'react-router-dom'
import './AdminSectionNav.css'

export default function AdminSectionNav({ sections, current }: {
  sections: { label: string; to: string; key: string }[]
  current: string
}) {
  return <nav className="admin-section-nav" aria-label="Secciones del panel">
    {sections.map(section => <Link key={section.key} to={section.to} aria-current={current === section.key ? 'page' : undefined}>
      {section.label}
    </Link>)}
  </nav>
}
