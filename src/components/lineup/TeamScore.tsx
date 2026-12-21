import { getTeamName } from '../../domain/teams';
import { Team } from '../../types/models';
import { formatPoints } from '../../utils/format';
import { TeamNameLink, UsernameLink } from '../common/TeamLinks';
import { TickingPoints } from '../common/TickingPoints';
import { UserAvatar } from '../common/UserAvatar';
import { ScoreSide } from './ScoreSide';
import { Side } from './side';

interface TeamScoreProps {
  team: Team;
  side: Side;
  isAhead: boolean;
}

export function TeamScore({ team: { user, points, projectedPoints }, side, isAhead }: TeamScoreProps) {
  return (
    <ScoreSide
      side={side}
      isAhead={isAhead}
      avatar={<UserAvatar url={user.avatarUrl} name={getTeamName(user)} />}
      score={
        <>
          <TickingPoints className="h2h-team-points" points={points} />
          {projectedPoints !== null && (
            <span className="h2h-team-projected" title="Projected points">{formatPoints(projectedPoints)}</span>
          )}
        </>
      }
    >
      <TeamNameLink user={user} className="h2h-team-name" />
      <UsernameLink user={user} className="h2h-team-username" />
    </ScoreSide>
  );
}
