import React, { useMemo, useState } from 'react';
import {
  Search,
  ExternalLink,
  FileCode2,
  RotateCcw,
  Filter,
  CheckCircle2
} from 'lucide-react';
import { getLeetCodeUrl } from '../utils/leetcode.js';

export default function ProblemsView({
  problems,
  todayDate,
  initialSessionFilter = 'ALL',
  onUpdateProblem,
  onOpenDrawer
}) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [diffFilter, setDiffFilter] = useState('ALL');
  const [sessionFilter, setSessionFilter] = useState(initialSessionFilter);
  const [revisionOnly, setRevisionOnly] = useState(false);
  const [todayOnly, setTodayOnly] = useState(false);

  const sessions = useMemo(() => {
    const map = new Map();
    for (const p of problems) {
      if (!map.has(p.sessionNumber)) {
        map.set(p.sessionNumber, p.sessionTopic);
      }
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [problems]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return problems.filter((p) => {
      const status = p.progress?.status || 'Not Started';
      if (statusFilter !== 'ALL' && status !== statusFilter) return false;
      if (diffFilter !== 'ALL' && p.difficulty !== diffFilter) return false;
      if (sessionFilter !== 'ALL' && String(p.sessionNumber) !== String(sessionFilter)) {
        return false;
      }
      if (revisionOnly && p.progress?.revisionNeeded !== 'Needed') return false;
      if (todayOnly && p.plannedDate !== todayDate) return false;
      if (q) {
        const hay = `${p.problemNumber} ${p.lcNumber} ${p.problemName} ${p.sessionTopic}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [problems, query, statusFilter, diffFilter, sessionFilter, revisionOnly, todayOnly, todayDate]);

  const resetFilters = () => {
    setQuery('');
    setStatusFilter('ALL');
    setDiffFilter('ALL');
    setSessionFilter('ALL');
    setRevisionOnly(false);
    setTodayOnly(false);
  };

  const hasActiveFilter =
    query ||
    statusFilter !== 'ALL' ||
    diffFilter !== 'ALL' ||
    sessionFilter !== 'ALL' ||
    revisionOnly ||
    todayOnly;

  return (
    <div className="arenaStack">
      <section className="panel">
        <div className="filterBar">
          <div className="searchBox">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search problem name, #, LC #, or topic..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="filterControls">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All Statuses</option>
              <option value="Not Started">Not Started</option>
              <option value="In Progress">In Progress</option>
              <option value="Done">Done</option>
            </select>

            <select value={diffFilter} onChange={(e) => setDiffFilter(e.target.value)}>
              <option value="ALL">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>

            <select value={sessionFilter} onChange={(e) => setSessionFilter(e.target.value)}>
              <option value="ALL">All 15 Sessions</option>
              {sessions.map(([num, topic]) => (
                <option key={num} value={String(num)}>
                  S{num}: {topic}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="chipRow">
          <span className="chipLabel">
            <Filter size={13} /> Quick Filters:
          </span>
          <button
            className={`filterChip ${todayOnly ? 'active' : ''}`}
            onClick={() => setTodayOnly((v) => !v)}
          >
            Today's Targets
          </button>
          <button
            className={`filterChip ${revisionOnly ? 'active' : ''}`}
            onClick={() => setRevisionOnly((v) => !v)}
          >
            Needs Revision
          </button>
          <button
            className={`filterChip ${diffFilter === 'Hard' ? 'active' : ''}`}
            onClick={() => setDiffFilter(diffFilter === 'Hard' ? 'ALL' : 'Hard')}
          >
            Hard Only
          </button>
          <button
            className={`filterChip ${statusFilter === 'Not Started' ? 'active' : ''}`}
            onClick={() =>
              setStatusFilter(statusFilter === 'Not Started' ? 'ALL' : 'Not Started')
            }
          >
            Unsolved
          </button>
          {hasActiveFilter && (
            <button className="filterChip reset" onClick={resetFilters}>
              <RotateCcw size={12} /> Reset
            </button>
          )}
          <span className="resultCount">
            Showing <strong>{filtered.length}</strong> of {problems.length}
          </span>
        </div>
      </section>

      <section className="panel tablePanel">
        <div className="tableScroll">
          <table className="dataTable">
            <thead>
              <tr>
                <th>#</th>
                <th>Problem</th>
                <th>Session</th>
                <th>Difficulty</th>
                <th>Planned Date</th>
                <th>Status</th>
                <th>Time / Notes</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="emptyTable">
                    No problems match your active filters.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const status = p.progress?.status || 'Not Started';
                  const isDone = status === 'Done';
                  const hasNotes = Boolean(
                    (p.progress?.notes && p.progress.notes.trim()) ||
                      (p.progress?.approach && p.progress.approach.trim()) ||
                      (p.progress?.codeSnippet && p.progress.codeSnippet.trim())
                  );

                  return (
                    <tr key={p.problemNumber} className={isDone ? 'rowDone' : ''}>
                      <td className="mono">{p.problemNumber}</td>
                      <td>
                        <div className="probCell">
                          <button
                            className="probLinkBtn"
                            onClick={() => onOpenDrawer(p)}
                          >
                            {p.problemName}
                          </button>
                          <div className="probSubRow">
                            <span className="lcMini">LC {p.lcNumber}</span>
                            {p.progress?.revisionNeeded === 'Needed' && (
                              <span className="revBadge needed">Revision Due</span>
                            )}
                            {p.progress?.revisionNeeded === 'Done' && (
                              <span className="revBadge done">Revised</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="sessionCell">
                          <strong>S{p.sessionNumber}</strong>
                          <small>{p.sessionTopic}</small>
                        </div>
                      </td>
                      <td>
                        <span className={`diffBadge ${p.difficulty.toLowerCase()}`}>
                          {p.difficulty}
                        </span>
                      </td>
                      <td className="mono">{p.plannedDate}</td>
                      <td>
                        <select
                          className={`statusSelect ${status.toLowerCase().replace(/\s+/g, '-')}`}
                          value={status}
                          onChange={(e) =>
                            onUpdateProblem(p, {
                              status: e.target.value,
                              solvedDate: e.target.value === 'Done' ? todayDate : ''
                            })
                          }
                        >
                          <option value="Not Started">Not Started</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Done">Done</option>
                        </select>
                      </td>
                      <td>
                        <div className="notesPreview">
                          {p.progress?.timeTaken && (
                            <span className="timeTag">{p.progress.timeTaken}</span>
                          )}
                          <span className="mutedText">
                            {p.progress?.approach || p.progress?.notes || (hasNotes ? 'Code saved' : '—')}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="rowActions">
                          <a
                            className="iconBtn sm"
                            href={getLeetCodeUrl(p.problemName, p.lcNumber)}
                            target="_blank"
                            rel="noreferrer"
                            title="Open on LeetCode"
                          >
                            <ExternalLink size={14} />
                          </a>
                          <button
                            className={`iconBtn sm ${hasNotes ? 'accent' : ''}`}
                            onClick={() => onOpenDrawer(p)}
                            title="Open Solution & Notes"
                          >
                            <FileCode2 size={14} />
                          </button>
                          <button
                            className={`iconBtn sm ${isDone ? 'done' : ''}`}
                            onClick={() =>
                              onUpdateProblem(p, {
                                status: isDone ? 'Not Started' : 'Done',
                                solvedDate: isDone ? '' : todayDate
                              })
                            }
                            title={isDone ? 'Mark Not Started' : 'Quick Mark Done'}
                          >
                            <CheckCircle2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
