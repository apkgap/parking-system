import { RiCarLine, RiDashboardLine, RiDownload2Line, RiParkingBoxLine, RiRefreshLine, RiRouteLine, RiSearchLine, RiSteering2Line } from '@remixicon/react';
import { createRoot, useEffect, useState } from '@wordpress/element';
import '../styles/saas-theme.css';
import '../styles/booking-surfaces.css';
import './dashboard.css';
import { getConfig, wpRest } from '../shared/api';
import { t } from '../shared/i18n';
import { TableSkeleton } from '../shared/Skeleton';

function exportRowsToCsv(filename, rows) {
	if (!rows.length) {
		return;
	}
	const headers = ['ID/Code', 'Name', 'Schedule/Info', 'Status'];
	const csvLines = [
		headers.join(','),
		...rows.map((r) =>
			[
				r.order_code || r.job_code || r.driver_code || r.id || '',
				r.fullname_park || r.driver_name || r.title || '',
				r.start_date ? `${r.start_date} - ${r.end_date || ''}` : r.phone || '',
				r.tracking_check_status || r.status_job || r.status || '',
			]
				.map((v) => `"${String(v).replace(/"/g, '""')}"`)
				.join(',')
		),
	];
	const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	a.click();
	URL.revokeObjectURL(url);
}

function FrontendDashboardApp() {
	const config = getConfig();
	const [activeTab, setActiveTab] = useState('parking');
	const [search, setSearch] = useState('');
	const [loading, setLoading] = useState(true);
	const [data, setData] = useState({ parking: [], rentals: [], drivers: [], transport: [] });

	const loadAll = async () => {
		setLoading(true);
		try {
			const [pk, rc, dr, tr] = await Promise.all([
				wpRest(`${config.restUrl}parking/v1/bookings?per_page=50`).catch(() => ({ data: [] })),
				wpRest(`${config.restUrl}carrental/v1/rentals?per_page=50`).catch(() => ({ data: [] })),
				wpRest(`${config.restUrl}taxi/v1/drivers?per_page=50`).catch(() => ({ data: [] })),
				wpRest(`${config.customRestUrl}ride_assignments?per_page=50`).catch(() => ({ data: [] })),
			]);
			setData({
				parking: Array.isArray(pk) ? pk : pk?.data || pk?.bookings || [],
				rentals: Array.isArray(rc) ? rc : rc?.data || rc?.rentals || [],
				drivers: Array.isArray(dr) ? dr : dr?.data || dr?.drivers || [],
				transport: Array.isArray(tr) ? tr : tr?.data || tr?.items || [],
			});
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		loadAll();
	}, []);

	const currentRows = (data[activeTab] || []).filter((row) => {
		if (!search.trim()) {
			return true;
		}
		return JSON.stringify(row).toLowerCase().includes(search.toLowerCase());
	});

	const tabs = [
		{ id: 'parking', label: t('จองที่จอดรถ', 'Parking'), icon: RiParkingBoxLine },
		{ id: 'rentals', label: t('จองเช่ารถ', 'Car Rentals'), icon: RiCarLine },
		{ id: 'drivers', label: t('พนักงานขับรถ', 'Drivers'), icon: RiSteering2Line },
		{ id: 'transport', label: t('งานรับ-ส่ง', 'Transport'), icon: RiRouteLine },
	];

	return (
		<div id="fluffy-dashboard-app" className="fluffy-dashboard fluffy-modern-shell fluffy-saas-shell">
			<div id="fluffy-dashboard-container" className="fluffy-dashboard__container mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
				<header id="fluffy-dashboard-header" className="fluffy-dashboard__header fluffy-modern-header fluffy-saas-header">
					<div className="fluffy-modern-header__identity">
						<span className="fluffy-modern-header__icon"><RiDashboardLine size={26} aria-hidden="true" /></span>
						<div>
							<h1 className="fluffy-dashboard__title fluffy-saas-title">{t('แดชบอร์ดจัดการระบบจอง', 'Booking Management Dashboard')}</h1>
							<p className="fluffy-dashboard__subtitle fluffy-saas-subtitle">
								{t('ติดตามสถานะการจองที่จอดรถ เช่ารถ คนขับ และงานรับ-ส่งแบบเรียลไทม์', 'Monitor parking bookings, car rentals, drivers, and ride assignments.')}
							</p>
						</div>
					</div>
					<div className="flex flex-wrap gap-2">
						<button
							type="button"
							disabled={loading || !currentRows.length}
							onClick={() => exportRowsToCsv(`fluffy-${activeTab}.csv`, currentRows)}
							className="fluffy-saas-btn fluffy-saas-btn-secondary"
						>
							<RiDownload2Line size={17} aria-hidden="true" />{t('ส่งออก CSV', 'Export CSV')}
						</button>
						<button type="button" onClick={loadAll} disabled={loading} className="fluffy-saas-btn fluffy-saas-btn-primary">
							<RiRefreshLine size={17} aria-hidden="true" />{loading ? t('กำลังโหลด...', 'Refreshing...') : t('รีเฟรชข้อมูล', 'Refresh')}
						</button>
					</div>
				</header>

				<div id="fluffy-dashboard-kpis" className="fluffy-dashboard__kpis">
					{tabs.map(({ id, label, icon: Icon }) => (
						<div className="fluffy-dashboard__kpi" key={id}>
							<span className="fluffy-dashboard__kpi-icon"><Icon size={21} aria-hidden="true" /></span>
							<div>
								<div className="fluffy-saas-kpi-label">{label}</div>
								<div className="fluffy-saas-kpi-value">{data[id].length}</div>
							</div>
						</div>
					))}
				</div>

				<div id="fluffy-dashboard-panel" className="fluffy-dashboard__panel">
					<div className="fluffy-dashboard__toolbar">
						<div id="fluffy-dashboard-tabs" className="fluffy-dashboard__tabs" role="group" aria-label={t('ประเภทข้อมูล', 'Record type')}>
							{tabs.map((tab) => (
								<button
									id={`fluffy-dash-tab-${tab.id}`}
									className="fluffy-dashboard__tab"
									aria-pressed={activeTab === tab.id}
									type="button"
									key={tab.id}
									onClick={() => setActiveTab(tab.id)}
								>
									{tab.label}
								</button>
							))}
						</div>
						<div className="fluffy-dashboard__search-box">
							<RiSearchLine size={18} aria-hidden="true" />
							<input
								id="fluffy-dashboard-search"
								className="fluffy-dashboard__search fluffy-saas-input"
								type="search"
								aria-label={t('ค้นหารายการ', 'Search records')}
								placeholder={t('ค้นหารหัส ชื่อ หรือทะเบียนรถ', 'Search code, name, or plate')}
								value={search}
								onChange={(e) => setSearch(e.target.value)}
							/>
						</div>
					</div>

					{loading ? (
						<TableSkeleton rows={6} />
					) : currentRows.length === 0 ? (
						<div className="fluffy-dashboard__empty">{t('ไม่พบข้อมูล', 'No records found.')}</div>
					) : (
						<div className="overflow-x-auto">
							<table id="fluffy-dashboard-table" className="fluffy-dashboard__table w-full border-collapse text-left text-sm">
								<thead className="bg-[#F1F5F9] text-xs font-semibold text-[#475569]">
									<tr>
										<th className="px-4 py-3">{t('รหัส', 'Code / ID')}</th>
										<th className="px-4 py-3">{t('ชื่อ / รายการ', 'Name / Title')}</th>
										<th className="px-4 py-3">{t('รายละเอียด / วันเวลา', 'Details / Schedule')}</th>
										<th className="px-4 py-3">{t('สถานะ', 'Status')}</th>
									</tr>
								</thead>
								<tbody className="fluffy-dashboard__table-body">
									{currentRows.map((row, idx) => (
										<tr key={row.id || idx} className="hover:bg-[#F8FAFC]">
											<td className="px-4 py-3 font-semibold text-[#0F172A]">
												{row.order_code || row.job_code || row.driver_code || row.id}
											</td>
											<td className="px-4 py-3 text-[#0F172A]">
												{row.fullname_park || row.driver_name || row.title || '-'}
											</td>
											<td className="px-4 py-3 text-[#64748B]">
												{row.start_date
													? `${row.start_date} → ${row.end_date || ''}`
													: row.phone || (typeof row.location_park === 'object' ? row.location_park?.name : row.location_park) || '-'}
											</td>
											<td className="px-4 py-3">
												<span className="fluffy-saas-pill bg-[var(--fluffy-primary-soft)] text-[#075c78]">
													{row.tracking_check_status || row.status_job || row.status || 'pending'}
												</span>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					)}
				</div>
			</div>
		</div>
	);
}

document.addEventListener('DOMContentLoaded', () => {
	const rootEl = document.getElementById('fluffy-dashboard-root');
	if (!rootEl) {
		return;
	}
	createRoot(rootEl).render(<FrontendDashboardApp />);
});
