import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';

import '../../../app/router/app_routes.dart';
import '../../../core/theme/ritma_colors.dart';
import '../../../core/theme/ritma_spacing.dart';
import '../../../core/utils/ritma_timezone.dart';
import '../../../core/widgets/async_state_view.dart';
import '../../../core/widgets/ritma_brand.dart';
import '../../../core/widgets/ritma_metric_tile.dart';
import '../../../core/widgets/ritma_page_container.dart';
import '../../../core/widgets/ritma_section_header.dart';
import '../../../core/widgets/ritma_status_pill.dart';
import '../../auth/application/auth_providers.dart';
import '../../booking/application/booking_providers.dart';
import '../../booking/domain/booking_models.dart';
import '../../facility_access/application/facility_access_providers.dart';
import '../../facility_access/domain/facility_access_models.dart';
import '../../organizations/application/organization_providers.dart';
import '../../organizations/domain/branch_model.dart';
import '../application/dashboard_providers.dart';
import '../domain/operational_metrics_model.dart';
import 'report_export_sheet.dart';

class LiveOpsDashboardView extends ConsumerWidget {
  const LiveOpsDashboardView({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final workspace = ref.watch(activeWorkspaceProvider);
    final windowDays = ref.watch(dashboardWindowDaysProvider);
    final selectedBranchFilter = ref.watch(dashboardBranchFilterProvider);
    final branches =
        ref.watch(orgBranchesProvider).asData?.value ?? const <BranchModel>[];
    final org = ref.watch(activeOrganizationProvider).asData?.value;
    final metricsAsync = ref.watch(operationalMetricsProvider);
    final visitsAsync = ref.watch(branchVisitsProvider);
    final sessionsAsync = ref.watch(classSessionsProvider);

    final numFmt = NumberFormat.decimalPattern();
    final canExport =
        workspace != null &&
        (workspace.hasPermission('checkin.read') ||
            workspace.hasPermission('payment.read') ||
            workspace.hasPermission('member.read') ||
            workspace.hasPermission('booking.read'));
    final scopedOrgBranch = workspace?.branchId ?? selectedBranchFilter;
    final phone = MediaQuery.sizeOf(context).width < 600;
    void exportReport() {
      showModalBottomSheet<void>(
        context: context,
        isScrollControlled: true,
        builder: (_) => ReportExportSheet(branchId: scopedOrgBranch),
      );
    }

    final branchFilterLabel = workspace?.branchId != null
        ? workspace!.scopeLabel
        : (selectedBranchFilter == null
              ? 'All Branches'
              : (branches
                        .where((b) => b.id == selectedBranchFilter)
                        .firstOrNull
                        ?.name ??
                    workspace?.scopeLabel ??
                    'All Branches'));

    return RefreshIndicator(
      onRefresh: () async {
        ref.invalidate(operationalMetricsProvider);
        ref.invalidate(branchVisitsProvider);
        ref.invalidate(classSessionsProvider);
      },
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        child: RitmaPageContainer(
          maxWidth: 1200,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Reveal(
                child: LayoutBuilder(
                  builder: (context, box) {
                    final compact = box.maxWidth < 660;
                    final actionPadding = EdgeInsets.symmetric(
                      horizontal: compact ? 9 : 18,
                    );
                    final actionText = compact
                        ? const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                          )
                        : null;
                    final outline = OutlinedButton.styleFrom(
                      foregroundColor: Colors.white,
                      backgroundColor: Colors.black45,
                      side: const BorderSide(color: Colors.white54),
                      padding: actionPadding,
                      textStyle: actionText,
                    );
                    final date = DateFormat('EEEE, d MMMM').format(
                      RitmaTimezone.toOrgWallClock(
                        DateTime.now(),
                        branches
                                .where((b) => b.id == scopedOrgBranch)
                                .firstOrNull
                                ?.timezone ??
                            org?.timezone,
                      ),
                    );
                    return ClubPanel(
                      photo: ClubImages.gym,
                      shade: compact ? .45 : .15,
                      padding: compact ? 14 : 28,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Container(
                                width: 26,
                                height: 2,
                                color: RitmaColors.electricLime,
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Text(
                                  date.toUpperCase(),
                                  style: const TextStyle(
                                    fontSize: 11,
                                    letterSpacing: 1.65,
                                    fontWeight: FontWeight.w800,
                                    color: Colors.white,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),
                          Text(
                            'Operations Console',
                            style: TextStyle(
                              fontFamily: 'Anton',
                              fontSize: compact ? 34 : 50,
                              height: 1.12,
                              color: Colors.white,
                            ),
                          ),
                          const SizedBox(height: 8),
                          Text(
                            [
                              branchFilterLabel,
                              if (workspace != null) workspace.organizationName,
                            ].join('  /  '),
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 14,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          const SizedBox(height: 20),
                          if (workspace != null)
                            Wrap(
                              spacing: RitmaSpacing.xs,
                              runSpacing: RitmaSpacing.xs,
                              children: [
                                if (workspace.hasPermission('checkin.perform'))
                                  FilledButton.icon(
                                    style: FilledButton.styleFrom(
                                      backgroundColor: RitmaColors.electricLime,
                                      foregroundColor: RitmaColors.obsidian,
                                      padding: actionPadding,
                                      textStyle: actionText,
                                    ),
                                    onPressed: () =>
                                        context.go(AppRoutes.opsCheckIn),
                                    icon: const Icon(
                                      Icons.qr_code_scanner,
                                      size: 18,
                                    ),
                                    label: const Text('Desk Check-In'),
                                  ),
                                if (workspace.hasPermission(
                                      'schedule.manage',
                                    ) ||
                                    workspace.hasPermission('booking.read'))
                                  OutlinedButton.icon(
                                    style: outline,
                                    onPressed: () =>
                                        context.go(AppRoutes.opsSchedule),
                                    icon: const Icon(
                                      Icons.event_note_outlined,
                                      size: 18,
                                    ),
                                    label: const Text('Class Schedule'),
                                  ),
                                if (workspace.hasPermission('member.read'))
                                  OutlinedButton.icon(
                                    style: outline,
                                    onPressed: () =>
                                        context.go(AppRoutes.opsMembers),
                                    icon: const Icon(
                                      Icons.people_outline,
                                      size: 18,
                                    ),
                                    label: const Text('Member Directory'),
                                  ),
                              ],
                            ),
                        ],
                      ),
                    );
                  },
                ),
              ),
              const SizedBox(height: 20),
              Wrap(
                alignment: WrapAlignment.spaceBetween,
                crossAxisAlignment: WrapCrossAlignment.center,
                spacing: 12,
                runSpacing: 12,
                children: [
                  SegmentedButton<int>(
                    showSelectedIcon: !phone,
                    segments: const [
                      ButtonSegment<int>(value: 7, label: Text('7 Days')),
                      ButtonSegment<int>(value: 30, label: Text('30 Days')),
                    ],
                    selected: <int>{windowDays},
                    onSelectionChanged: (selection) {
                      if (selection.isNotEmpty) {
                        ref
                            .read(dashboardWindowDaysProvider.notifier)
                            .setWindow(selection.first);
                      }
                    },
                  ),

                  Wrap(
                    crossAxisAlignment: WrapCrossAlignment.center,
                    alignment: WrapAlignment.start,
                    spacing: 4,
                    children: [
                      if (canExport && phone)
                        IconButton(
                          onPressed: exportReport,
                          tooltip: 'Export Report',
                          icon: const Icon(Icons.download_outlined),
                        )
                      else if (canExport)
                        OutlinedButton.icon(
                          onPressed: exportReport,
                          icon: const Icon(Icons.download_outlined, size: 18),
                          label: const Text('Export Report'),
                        ),
                      IconButton(
                        tooltip: 'Refresh KPIs',
                        onPressed: () {
                          ref.invalidate(operationalMetricsProvider);
                          ref.invalidate(branchVisitsProvider);
                          ref.invalidate(classSessionsProvider);
                        },
                        icon: const Icon(Icons.refresh),
                      ),
                    ],
                  ),
                  if (workspace != null &&
                      workspace.branchId == null &&
                      branches.isNotEmpty)
                    SizedBox(
                      width: phone ? double.infinity : 284,
                      child: DropdownButtonFormField<String?>(
                        key: ValueKey(
                          'dash-branch-${selectedBranchFilter ?? 'all'}',
                        ),
                        initialValue: selectedBranchFilter,
                        isExpanded: true,
                        decoration: const InputDecoration(
                          labelText: 'Dashboard Branch Scope',
                          isDense: true,
                          prefixIcon: Icon(Icons.filter_alt_outlined),
                        ),
                        items: [
                          const DropdownMenuItem<String?>(
                            value: null,
                            child: Text('All Branches (Org-Wide)'),
                          ),
                          ...branches.map(
                            (b) => DropdownMenuItem<String?>(
                              value: b.id,
                              child: Text(
                                '${b.name} (${b.code})',
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                          ),
                        ],
                        onChanged: (val) => ref
                            .read(dashboardBranchFilterProvider.notifier)
                            .setBranch(val),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 16),
              AsyncStateView<OperationalMetricsModel>(
                value: metricsAsync,
                onRetry: () => ref.invalidate(operationalMetricsProvider),
                data: (metrics) {
                  final tiles = <Widget>[
                    RitmaMetricTile(
                      label: 'Active Members',
                      value: numFmt.format(metrics.activeMembers),
                      caption: 'Current roster',
                      icon: Icons.people_outline,
                    ),
                    RitmaMetricTile(
                      label: "Today's Gym Visits",
                      value: numFmt.format(metrics.todayVisits),
                      caption: 'Verified entries',
                      icon: Icons.qr_code_scanner,
                      highlighted: true,
                    ),
                    RitmaMetricTile(
                      label: 'Class Occupancy',
                      value: '${metrics.classOccupancyPct.toStringAsFixed(1)}%',
                      caption:
                          '${metrics.classConfirmedTotal}/${metrics.classCapacityTotal} seats',
                      icon: Icons.event_available_outlined,
                    ),
                    RitmaMetricTile(
                      label: 'Net Revenue (${windowDays}d)',
                      value: RitmaTimezone.formatMoney(
                        metrics.windowRevenueMinor,
                        org?.currencyCode,
                      ),
                      caption: 'Paid net of refunds',
                      icon: Icons.payments_outlined,
                    ),
                    RitmaMetricTile(
                      label: 'Expiring in 7d',
                      value: numFmt.format(metrics.expiringEntitlements7d),
                      caption: 'Renewals due',
                      icon: Icons.schedule_outlined,
                    ),
                  ];

                  return LayoutBuilder(
                    builder: (context, constraints) {
                      final scaleLarge =
                          MediaQuery.textScalerOf(context).scale(14) > 16;
                      final width = constraints.maxWidth;
                      const gap = 12.0;
                      final cols = width < 300 || (scaleLarge && width < 420)
                          ? 1
                          : width >= (scaleLarge ? 1160 : 930)
                          ? 5
                          : width >= 610
                          ? 3
                          : 2;
                      final rows = <Widget>[];
                      for (int i = 0; i < tiles.length; i += cols) {
                        if (i > 0) rows.add(const SizedBox(height: gap));
                        rows.add(
                          IntrinsicHeight(
                            child: Row(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                for (final (n, tile)
                                    in tiles.skip(i).take(cols).indexed) ...[
                                  if (n > 0) const SizedBox(width: gap),
                                  Expanded(child: tile),
                                ],
                              ],
                            ),
                          ),
                        );
                      }
                      return Column(children: rows);
                    },
                  );
                },
              ),
              const SizedBox(height: RitmaSpacing.lg),
              LayoutBuilder(
                builder: (context, constraints) {
                  final twoColumn = constraints.maxWidth >= 880;
                  final checkInsSection = _RecentCheckInsPanel(
                    visitsAsync: visitsAsync,
                    onRetry: () => ref.invalidate(branchVisitsProvider),
                    onOpenCheckIn:
                        workspace?.hasPermission('checkin.perform') == true
                        ? () => context.go(AppRoutes.opsCheckIn)
                        : null,
                  );
                  final upcomingClassesSection = _UpcomingClassesPanel(
                    sessionsAsync: sessionsAsync,
                    onRetry: () => ref.invalidate(classSessionsProvider),
                    onOpenSchedule: () => context.go(AppRoutes.opsSchedule),
                  );

                  if (twoColumn) {
                    return Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(child: checkInsSection),
                        const SizedBox(width: RitmaSpacing.md),
                        Expanded(child: upcomingClassesSection),
                      ],
                    );
                  }
                  return Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      checkInsSection,
                      const SizedBox(height: RitmaSpacing.lg),
                      upcomingClassesSection,
                    ],
                  );
                },
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _RecentCheckInsPanel extends StatelessWidget {
  const _RecentCheckInsPanel({
    required this.visitsAsync,
    required this.onRetry,
    this.onOpenCheckIn,
  });

  final AsyncValue<List<FacilityVisitModel>> visitsAsync;
  final VoidCallback onRetry;
  final VoidCallback? onOpenCheckIn;

  @override
  Widget build(BuildContext context) {
    final fmt = DateFormat.MMMd().add_jm();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        RitmaSectionHeader(
          title: 'Recent Check-Ins',
          subtitle: 'Latest entries at reception',
          trailing: onOpenCheckIn != null
              ? TextButton(
                  onPressed: onOpenCheckIn,
                  child: const Text('Desk Console'),
                )
              : null,
        ),
        const SizedBox(height: RitmaSpacing.sm),
        AsyncStateView<List<FacilityVisitModel>>(
          value: visitsAsync,
          isEmpty: (visits) => visits.isEmpty,
          emptyTitle: 'No check-ins recorded yet',
          emptyMessage:
              'Entries logged via QR or manual desk reception appear here.',
          onRetry: onRetry,
          data: (visits) => Column(
            children: visits
                .take(5)
                .map(
                  (v) => Padding(
                    padding: const EdgeInsets.only(bottom: RitmaSpacing.xs),
                    child: Card(
                      child: ListTile(
                        leading: CircleAvatar(
                          backgroundColor: v.checkedOutAt == null
                              ? Theme.of(context).colorScheme.primaryContainer
                              : Theme.of(context)
                                    .colorScheme
                                    .secondaryContainer,
                          child: Icon(
                            v.checkInMethod == 'qr'
                                ? Icons.qr_code_scanner
                                : Icons.badge_outlined,
                            size: 18,
                            color: v.checkedOutAt == null
                                ? Theme.of(context)
                                      .colorScheme
                                      .onPrimaryContainer
                                : Theme.of(context)
                                      .colorScheme
                                      .onSecondaryContainer,
                          ),
                        ),
                        title: Text(
                          (v.memberName != null &&
                                  v.memberName!.trim().isNotEmpty)
                              ? v.memberName!
                              : 'Member ${v.memberId.substring(0, 8)}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                        subtitle: Text(
                          '${fmt.format(v.checkedInAt.toLocal())} • ${v.checkInMethod.toUpperCase()}',
                        ),
                        trailing: RitmaStatusPill(
                          label: v.checkedOutAt == null ? 'ON FLOOR' : 'OUT',
                          tone: v.checkedOutAt == null
                              ? RitmaPillTone.success
                              : RitmaPillTone.neutral,
                        ),
                      ),
                    ),
                  ),
                )
                .toList(),
          ),
        ),
      ],
    );
  }
}

class _UpcomingClassesPanel extends StatelessWidget {
  const _UpcomingClassesPanel({
    required this.sessionsAsync,
    required this.onRetry,
    required this.onOpenSchedule,
  });

  final AsyncValue<List<ClassSessionModel>> sessionsAsync;
  final VoidCallback onRetry;
  final VoidCallback onOpenSchedule;

  @override
  Widget build(BuildContext context) {
    final fmt = DateFormat.MMMEd().add_jm();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        RitmaSectionHeader(
          title: 'Upcoming Classes',
          subtitle: 'Bookings and available seats',
          trailing: TextButton(
            onPressed: onOpenSchedule,
            child: const Text('All Sessions'),
          ),
        ),
        const SizedBox(height: RitmaSpacing.sm),
        AsyncStateView<List<ClassSessionModel>>(
          value: sessionsAsync,
          isEmpty: (list) => list.isEmpty,
          emptyTitle: 'No upcoming classes',
          emptyMessage: 'Publish a studio session to start accepting bookings.',
          onRetry: onRetry,
          data: (sessions) {
            final active = sessions
                .where((s) => s.status != SessionStatus.cancelled)
                .take(5)
                .toList();
            if (active.isEmpty) {
              return Card(
                child: Padding(
                  padding: const EdgeInsets.all(RitmaSpacing.md),
                  child: Text(
                    'All upcoming sessions are currently cancelled.',
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                ),
              );
            }
            return Column(
              children: active.map((session) {
                final ratio = session.capacity > 0
                    ? (session.confirmedCount / session.capacity)
                          .clamp(0.0, 1.0)
                          .toDouble()
                    : 0.0;
                return Padding(
                  padding: const EdgeInsets.only(bottom: RitmaSpacing.xs),
                  child: Card(
                    child: Padding(
                      padding: const EdgeInsets.all(RitmaSpacing.md),
                      child: Row(
                        children: [
                          if (MediaQuery.sizeOf(context).width >= 480) ...[
                            ClipRRect(
                              borderRadius: BorderRadius.circular(10),
                              child: Image.asset(
                                ClassArtwork.forTitle(session.title).photo,
                                width: 70,
                                height: 70,
                                fit: BoxFit.cover,
                                excludeFromSemantics: true,
                              ),
                            ),
                            const SizedBox(width: 14),
                          ],
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Expanded(
                                      child: Text(
                                        session.title,
                                        style: Theme.of(context)
                                            .textTheme
                                            .titleSmall,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ),
                                    const SizedBox(width: RitmaSpacing.xs),
                                    RitmaStatusPill(
                                      label: session.isFull
                                          ? 'FULL (${session.confirmedCount}/${session.capacity})'
                                          : '${session.confirmedCount}/${session.capacity}',
                                      tone: session.isFull
                                          ? RitmaPillTone.warning
                                          : RitmaPillTone.success,
                                    ),
                                  ],
                                ),
                                const SizedBox(height: RitmaSpacing.xxs),
                                Text(
                                  '${fmt.format(session.startsAt.toLocal())}'
                                  '${session.instructorDisplayName.isNotEmpty ? ' • ${session.instructorDisplayName}' : ''}',
                                  style: Theme.of(context).textTheme.bodySmall,
                                ),
                                const SizedBox(height: RitmaSpacing.xs),
                                ClipRRect(
                                  borderRadius: BorderRadius.circular(
                                    RitmaRadius.sm,
                                  ),
                                  child: LinearProgressIndicator(
                                    value: ratio,
                                    minHeight: 6,
                                    backgroundColor: Theme.of(context)
                                        .colorScheme
                                        .surface,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              }).toList(),
            );
          },
        ),
      ],
    );
  }
}
