export interface EspnScoreboardDto {
  events?: EspnEventDto[] | null;
}

export interface EspnEventDto {
  id: string;
  status?: {
    clock?: number | null;
    period?: number | null;
    type?: { completed?: boolean; state?: string | null } | null;
  } | null;
  competitions?: { competitors?: { team?: { abbreviation?: string | null } | null }[] | null }[] | null;
}

export interface EspnAthleteDto {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
}

export interface EspnTeamPlayersDto {
  team: { abbreviation: string };
  statistics?: { athletes?: { athlete: EspnAthleteDto }[] | null }[] | null;
}

export interface EspnPlayDto {
  text?: string | null;
}

export interface EspnGameSummaryDto {
  boxscore?: { players?: EspnTeamPlayersDto[] | null } | null;
  drives?: { previous?: { plays?: EspnPlayDto[] | null }[] | null } | null;
  article?: { story?: string | null } | null;
}
