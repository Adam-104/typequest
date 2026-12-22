import {useCallback, useState} from 'react';

import AdminShell from '../../components/AdminShell';
import {ErrorState, LoadingRows} from '../../components/PageStates';
import {useAuth} from '../../context/AuthContext';
import useAsync from '../../hooks/useAsync';
import {adminService} from '../../services/adminService';
import {formatDate} from '../../utils/adminFormat';
import {actionLabel} from '../../utils/auditLabels';

const PAGE_SIZE = 20;

export default function AdminAudit() {
    const {authRequest} = useAuth();
    const [page, setPage] = useState(0);

    const load = useCallback(
        () => adminService.auditLog(authRequest, {page, size: PAGE_SIZE}),
        [authRequest, page],
    );
    const {data, loading, error, reload} = useAsync(load);

    const items = data?.items ?? [];
    const pages = data ? Math.max(1, Math.ceil(data.total / data.size)) : 1;

    return (
        <AdminShell
            title="Activity."
            intro="Every change an admin makes, newest first. Entries cannot be edited or removed here."
        >
            <section className="page-card">
                {error && !data ? (
                    <ErrorState message={error} onRetry={reload}/>
                ) : loading && !data ? (
                    <LoadingRows count={6}/>
                ) : items.length === 0 ? (
                    <p className="page-note">Nothing has been changed yet.</p>
                ) : (
                    <div className="table-scroll">
                        <table className="data-table admin-table">
                            <thead>
                                <tr>
                                    <th>When</th>
                                    <th>Admin</th>
                                    <th>Action</th>
                                    <th>Target</th>
                                    <th>Details</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((row) => (
                                    <tr key={row.id}>
                                        <td>{formatDate(row.createdAt)}</td>
                                        <td><strong>{row.admin}</strong></td>
                                        <td>{actionLabel(row.action)}</td>
                                        <td>
                                            {row.targetLabel || '—'}
                                            <small className="admin-sub">{row.targetType}</small>
                                        </td>
                                        <td>{row.details || '—'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {pages > 1 && (
                    <div className="admin-pager">
                        <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>
                            ← Newer
                        </button>
                        <span>Page {page + 1} of {pages}</span>
                        <button type="button" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>
                            Older →
                        </button>
                    </div>
                )}
            </section>
        </AdminShell>
    );
}
