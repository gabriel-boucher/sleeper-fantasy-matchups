import { ReactNode } from 'react';
import { Side } from './side';

interface ScoreSideProps {
  side: Side;
  isAhead: boolean;
  avatar?: ReactNode;
  score?: ReactNode;
  children: ReactNode;
}

export function ScoreSide({ side, isAhead, avatar, score, children }: ScoreSideProps) {
  return (
    <div className={`h2h-team ${side} ${isAhead ? 'ahead' : ''}`}>
      <span className="h2h-team-who">
        {avatar}
        <span className="h2h-team-identity">{children}</span>
      </span>
      {score && <span className="h2h-team-score">{score}</span>}
    </div>
  );
}
