import { cn } from '../../lib/utils';
import './Card.css';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  padding?: 'sm' | 'md' | 'lg';
}

export function Card({ children, className, hover, padding = 'md' }: CardProps) {
  return (
    <div className={cn('card glass', `card-${padding}`, hover && 'card-hover', className)}>
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  icon,
  trend,
  accent = 'yellow',
}: {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  trend?: string;
  accent?: 'yellow' | 'red' | 'green';
}) {
  return (
    <Card className={cn('stat-card', `stat-accent-${accent}`)} hover>
      <div className="stat-card-top">
        {icon && <div className="stat-icon">{icon}</div>}
        {trend && <span className="stat-trend">{trend}</span>}
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </Card>
  );
}
