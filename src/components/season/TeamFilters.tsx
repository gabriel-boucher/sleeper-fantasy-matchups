import { useSeasonSelectionContext } from '../../context/seasonSelectionContext';
import { formatRecord } from '../../domain/records';
import { getTeamName } from '../../domain/teams';
import { User, UserId } from '../../types/models';
import { ListboxOption } from '../common/Listbox';
import { ListboxField } from '../common/ListboxField';
import { UsernameLink } from '../common/TeamLinks';
import { FilterPortal } from '../league/FilterPortal';

interface TeamFiltersProps {
  users: User[];
}

export function TeamFilters({ users }: TeamFiltersProps) {
  const { userId, scheduleOwnerId, teamSeason, selectTeam, selectSchedule } = useSeasonSelectionContext();
  const manager = users.find(user => user.id === userId);
  const scheduleOwner = users.find(user => user.id === scheduleOwnerId);

  const formatRecordOnScheduleOf = (ownerId: UserId) => {
    const record = teamSeason.recordsByScheduleOwner.get(ownerId);
    return record && formatRecord(record);
  };
  const toTeamOption = (user: User): ListboxOption => ({ value: user.id, label: getTeamName(user) });
  const toScheduleOption = (user: User): ListboxOption => ({ ...toTeamOption(user), detailInOpenList: formatRecordOnScheduleOf(user.id) });

  return (
    <FilterPortal name="teamFields">
      <ListboxField
        id="user-select"
        label="Team"
        value={userId}
        options={users.map(toTeamOption)}
        promptWhenNothingChosen="Select a team"
        labelExtra={manager && <ManagedBy user={manager} />}
        onChange={selectTeam}
      />
      <ListboxField
        id="opponent-select"
        label="Schedule"
        value={scheduleOwnerId}
        options={users.filter(user => user.id !== userId).map(toScheduleOption)}
        emptyValueOption={{ label: 'Own schedule', detailInOpenList: formatRecordOnScheduleOf(userId) }}
        disabled={!userId}
        labelExtra={scheduleOwner && <ManagedBy user={scheduleOwner} />}
        onChange={selectSchedule}
      />
    </FilterPortal>
  );
}

function ManagedBy({ user }: { user: User }) {
  if (user.managerId === null) return <UsernameLink user={user} />;
  return <>Managed by <UsernameLink user={user} /></>;
}
