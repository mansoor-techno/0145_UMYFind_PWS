import { Link } from 'react-router-dom';
import { CalendarDays, MapPin } from 'lucide-react';
import { formatDay, plural } from '../lib/format';
import { Photo, StatusChip, TypeTag } from './ui';

// report: a full report, or the short version inside a saved item.
export default function ReportCard({ report, showClaims = false, children }) {
  const icon = report.category?.icon || report.categoryIcon;
  const category = report.category?.name || report.categoryName;
  return (
    <article className="card report-card">
      <div className="media"><Photo url={report.photoUrl} icon={icon} /><TypeTag type={report.type} /></div>
      <div className="body">
        <div className="row between"><span className="muted">{category}</span><StatusChip status={report.status} /></div>
        <h3><Link to={`/reports/${report.id}`}>{report.title}</Link></h3>
        <p className="meta"><MapPin size={16} aria-hidden="true" />{report.location}</p>
        <p className="meta"><CalendarDays size={16} aria-hidden="true" />{formatDay(report.eventDate)}</p>
        {showClaims && report.type === 'FOUND' && <p className="meta">{plural(report.claimCount, 'claim')}</p>}
        {children}
      </div>
    </article>
  );
}
