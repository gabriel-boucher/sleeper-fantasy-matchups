import { useLineupPlayerStatusContext } from '../../context/lineupPlayerStatusContext';
import { getLineupAdvice, getSlotAbbreviation, isEmptySlot, LineupAdvice, LineupPlayer } from '../../domain/lineup';
import { PlayerId } from '../../types/models';
import { formatPoints, MISSING_VALUE } from '../../utils/format';
import { EmptyPlayerAvatar, PlayerAvatar } from './PlayerAvatar';
import { Side } from './side';

export interface LineupRow {
  slot: string;
  left: LineupPlayer | null;
  right: LineupPlayer | null;
}

interface LineupSectionProps {
  title: string;
  rows: LineupRow[];
  injuredPlayerIds?: ReadonlySet<PlayerId> | null;
}

interface PlayerCellProps {
  lineupPlayer: LineupPlayer | null;
  side: Side;
  injuredPlayerIds: ReadonlySet<PlayerId> | null;
}

interface PlayerIdentityProps {
  lineupPlayer: LineupPlayer;
  isInjured: boolean;
}

const ADVICE_LABELS: Record<LineupAdvice, string> = {
  sit: 'Should sit',
  start: 'Should start'
};

export function LineupSection({ title, rows, injuredPlayerIds = null }: LineupSectionProps) {
  return (
    <section className="lineup-section">
      <h3 className="section-title lineup-section-title">{title}</h3>
      <div className="h2h-lineup">
        {rows.map((row, i) => (
          <div className="h2h-row h2h-player-row" key={`${row.left?.id}-${row.right?.id}-${i}`}>
            <PlayerCell lineupPlayer={row.left} side="left" injuredPlayerIds={injuredPlayerIds} />
            <SlotBadge slot={row.slot} />
            <PlayerCell lineupPlayer={row.right} side="right" injuredPlayerIds={injuredPlayerIds} />
          </div>
        ))}
      </div>
    </section>
  );
}

function PlayerCell({ lineupPlayer, side, injuredPlayerIds }: PlayerCellProps) {
  if (!lineupPlayer) return <div className={`h2h-player ${side}`} />;

  return (
    <div className={`h2h-player ${side}`}>
      {isEmptySlot(lineupPlayer)
        ? <EmptySlotIdentity />
        : (
          <PlayerIdentity
            lineupPlayer={lineupPlayer}
            isInjured={injuredPlayerIds?.has(lineupPlayer.id) ?? false}
          />
        )}
      <span className="h2h-player-points">
        <span className="h2h-player-actual">{isEmptySlot(lineupPlayer) ? MISSING_VALUE : formatPoints(lineupPlayer.points)}</span>
        {lineupPlayer.projected !== null && (
          <span className="h2h-player-projected" title="Projected points">{formatPoints(lineupPlayer.projected)}</span>
        )}
      </span>
    </div>
  );
}

function EmptySlotIdentity() {
  return (
    <span className="lineup-player-info">
      <EmptyPlayerAvatar />
      <span className="lineup-player-empty">Empty</span>
    </span>
  );
}

function PlayerIdentity({ lineupPlayer, isInjured }: PlayerIdentityProps) {
  const { id, player } = lineupPlayer;
  const { showNflTeams, isOnBye: isPlayerOnBye } = useLineupPlayerStatusContext();
  const isOnBye = isPlayerOnBye(player);
  const nflTeam = showNflTeams && player?.nflTeam ? ` · ${player.nflTeam}` : '';

  return (
    <span className="lineup-player-info">
      <PlayerAvatar playerId={id} player={player} />
      <span className="lineup-player-text">
        <span className="lineup-player-name">{player?.name ?? `Player ${id}`}</span>
        <span className="lineup-player-meta">
          {player && <span className="lineup-player-meta-text">{player.positions.join('/')}{nflTeam}</span>}
          {isOnBye && <span className="lineup-player-bye" title="Bye week: no NFL game this week">Bye</span>}
          {isInjured && <InjuredBadge />}
          <AdviceBadge lineupPlayer={lineupPlayer} isOnBye={isOnBye} />
        </span>
      </span>
    </span>
  );
}

function SlotBadge({ slot }: { slot: string }) {
  return <span className={`slot-badge slot-${slot}`}>{getSlotAbbreviation(slot)}</span>;
}

function InjuredBadge() {
  return (
    <span className="lineup-tag-badge injured" title="Got injured during the game and did not return (counted in the Injuries column)">
      Injured
    </span>
  );
}

function AdviceBadge({ lineupPlayer, isOnBye }: { lineupPlayer: LineupPlayer; isOnBye: boolean }) {
  const advice = getLineupAdvice(lineupPlayer);
  const isPointlessToStart = advice === 'start' && isOnBye;
  return advice && !isPointlessToStart && <span className={`lineup-tag-badge ${advice}`}>{ADVICE_LABELS[advice]}</span>;
}
