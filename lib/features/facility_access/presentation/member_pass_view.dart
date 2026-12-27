import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:qr_flutter/qr_flutter.dart';

import '../../../core/theme/ritma_colors.dart';
import '../../../core/theme/ritma_spacing.dart';
import '../../../core/widgets/async_state_view.dart';
import '../../../core/widgets/ritma_brand.dart';
import '../../../core/widgets/ritma_metric_tile.dart';
import '../../../core/widgets/ritma_page_container.dart';
import '../../../core/widgets/ritma_section_header.dart';
import '../../../core/widgets/ritma_status_pill.dart';
import '../../auth/application/auth_providers.dart';
import '../../packages/application/package_providers.dart';
import '../../packages/domain/package_models.dart';
import '../application/facility_access_providers.dart';
import '../domain/facility_access_models.dart';

class MemberPassView extends ConsumerWidget {
  const MemberPassView({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final workspace = ref.watch(activeWorkspaceProvider);
    final memberId = workspace?.memberId;
    final theme = Theme.of(context);

    if (workspace == null || memberId == null) {
      return Padding(
        padding: const EdgeInsets.all(RitmaSpacing.lg),
        child: Card(
          child: Padding(
            padding: const EdgeInsets.all(RitmaSpacing.md),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'No Member Profile Linked',
                  style: theme.textTheme.titleMedium,
                ),
                const SizedBox(height: RitmaSpacing.xs),
                Text(
                  'This workspace role is not linked to a member pass record yet.',
                  style: theme.textTheme.bodySmall,
                ),
              ],
            ),
          ),
        ),
      );
    }

    final walletAsync = ref.watch(memberWalletProvider(memberId));
    final qrAsync = ref.watch(memberQrPassProvider);
    final visitsAsync = ref.watch(memberVisitsProvider);

    return RefreshIndicator(
      onRefresh: () async {
        ref.invalidate(memberWalletProvider(memberId));
        ref.invalidate(memberQrPassProvider);
        ref.invalidate(memberVisitsProvider);
      },
      child: SingleChildScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        child: RitmaPageContainer(
          maxWidth: 1056,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Reveal(
                child: ClubPanel(
                  photo: ClubImages.rack,
                  shade: .42,
                  padding: MediaQuery.sizeOf(context).width < 500 ? 14 : 26,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Wrap(
                        alignment: WrapAlignment.spaceBetween,
                        runSpacing: 12,
                        spacing: 12,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          RitmaBrand(onPhoto: true, size: 22),
                          Text(
                            'Digital Access Pass',
                            style: TextStyle(
                              color: RitmaColors.electricLime,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 1.1,
                              fontSize: 13,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 20),
                      LayoutBuilder(
                        builder: (context, constraints) {
                          final wide = constraints.maxWidth >= 680;
                          final walletSection =
                              AsyncStateView<MemberWalletSnapshot>(
                                value: walletAsync,
                                onRetry: () => ref.invalidate(
                                  memberWalletProvider(memberId),
                                ),
                                data: (wallet) {
                                  final hasAccess =
                                      wallet.hasActiveFacilityAccess;
                                  return Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.stretch,
                                    children: [
                                      Text(
                                        workspace.organizationName,
                                        style: TextStyle(
                                          fontFamily: 'Anton',
                                          fontSize: wide ? 42 : 28,
                                          height: 1.14,
                                          color: Colors.white,
                                        ),
                                      ),
                                      const SizedBox(height: 4),
                                      Text(
                                        workspace.scopeLabel,
                                        style: theme.textTheme.bodyMedium
                                            ?.copyWith(color: Colors.white70),
                                      ),
                                      const SizedBox(height: 14),
                                      Wrap(
                                        spacing: RitmaSpacing.xs,
                                        runSpacing: RitmaSpacing.xs,
                                        children: [
                                          RitmaStatusPill(
                                            label: hasAccess
                                                ? 'Facility Access Active'
                                                : 'No Active Facility Pass',
                                            icon: hasAccess
                                                ? Icons.verified_user_outlined
                                                : Icons.lock_outline,
                                            tone: hasAccess
                                                ? RitmaPillTone.success
                                                : RitmaPillTone.warning,
                                          ),
                                        ],
                                      ),
                                      const SizedBox(height: RitmaSpacing.md),
                                      Row(
                                        children: [
                                          Expanded(
                                            child: RitmaMetricTile(
                                              label: 'Class Credits',
                                              value:
                                                  '${wallet.totalClassCredits}',
                                              caption: 'Booking balance',
                                              icon: Icons
                                                  .confirmation_number_outlined,
                                              highlighted:
                                                  wallet.totalClassCredits > 0,
                                            ),
                                          ),
                                          const SizedBox(
                                            width: RitmaSpacing.sm,
                                          ),
                                          Expanded(
                                            child: RitmaMetricTile(
                                              label: 'PT Credits',
                                              value: '${wallet.totalPtCredits}',
                                              caption: '1-on-1 balance',
                                              icon:
                                                  Icons.fitness_center_outlined,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ],
                                  );
                                },
                              );

                          final qrSection = AsyncStateView<QrPassToken?>(
                            value: qrAsync,
                            onRetry: () => ref.invalidate(memberQrPassProvider),
                            data: (pass) {
                              if (pass == null) {
                                return Text(
                                  'Unable to issue a dynamic QR token.',
                                  style: theme.textTheme.bodySmall,
                                );
                              }
                              final expFmt = DateFormat.Hms().format(
                                pass.expiresAt.toLocal(),
                              );
                              return Column(
                                children: [
                                  Center(
                                    child: Container(
                                      padding: const EdgeInsets.all(12),
                                      decoration: BoxDecoration(
                                        color: Colors.white,
                                        borderRadius: BorderRadius.circular(
                                          RitmaRadius.lg,
                                        ),
                                        border: Border.all(
                                          color: theme.colorScheme.primary
                                              .withValues(alpha: 0.5),
                                          width: 1.5,
                                        ),
                                      ),
                                      child: QrImageView(
                                        data: pass.token,
                                        size: wide ? 184 : 166,
                                        backgroundColor: Colors.white,
                                      ),
                                    ),
                                  ),
                                  const SizedBox(height: RitmaSpacing.sm),
                                  Text(
                                    'Valid for ${pass.ttlSeconds}s • Expires at $expFmt',
                                    style: theme.textTheme.bodySmall?.copyWith(
                                      color: Colors.white,
                                    ),
                                    textAlign: TextAlign.center,
                                  ),
                                  const SizedBox(height: RitmaSpacing.sm),
                                  Wrap(
                                    alignment: WrapAlignment.center,
                                    spacing: RitmaSpacing.xs,
                                    runSpacing: RitmaSpacing.xs,
                                    children: [
                                      FilledButton.icon(
                                        style: FilledButton.styleFrom(
                                          backgroundColor:
                                              RitmaColors.electricLime,
                                          foregroundColor: RitmaColors.obsidian,
                                          shape: const StadiumBorder(),
                                        ),
                                        onPressed: () => ref.invalidate(
                                          memberQrPassProvider,
                                        ),
                                        icon: const Icon(
                                          Icons.refresh,
                                          size: 18,
                                        ),
                                        label: const Text('Rotate QR'),
                                      ),
                                      OutlinedButton.icon(
                                        style: OutlinedButton.styleFrom(
                                          shape: const StadiumBorder(),
                                          backgroundColor: Colors.black54,
                                          foregroundColor: Colors.white,
                                          side: const BorderSide(
                                            color: Colors.white38,
                                          ),
                                        ),
                                        onPressed: () async {
                                          await Clipboard.setData(
                                            ClipboardData(text: pass.token),
                                          );
                                          if (!context.mounted) {
                                            return;
                                          }
                                          ScaffoldMessenger.of(
                                            context,
                                          ).showSnackBar(
                                            const SnackBar(
                                              content: Text('QR token copied.'),
                                            ),
                                          );
                                        },
                                        icon: const Icon(Icons.copy, size: 18),
                                        label: const Text('Copy Token'),
                                      ),
                                    ],
                                  ),
                                ],
                              );
                            },
                          );

                          if (wide) {
                            return Row(
                              crossAxisAlignment: CrossAxisAlignment.center,
                              children: [
                                Expanded(flex: 6, child: walletSection),
                                const SizedBox(width: 24),
                                const SizedBox(
                                  height: 260,
                                  child: VerticalDivider(
                                    width: 1,
                                    color: Colors.white30,
                                  ),
                                ),
                                const SizedBox(width: 24),
                                Expanded(flex: 5, child: qrSection),
                              ],
                            );
                          }
                          return Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              qrSection,
                              const Divider(color: Colors.white30, height: 34),
                              walletSection,
                            ],
                          );
                        },
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: RitmaSpacing.lg),
              _MemberEntitlementsAndLedgerSection(walletAsync: walletAsync),
              const SizedBox(height: RitmaSpacing.lg),
              RitmaSectionHeader(
                title: 'Recent Facility Visits',
                subtitle: 'Verified check-ins and checkout timestamps',
                trailing: IconButton(
                  tooltip: 'Refresh visits',
                  onPressed: () => ref.invalidate(memberVisitsProvider),
                  icon: const Icon(Icons.refresh),
                ),
              ),
              const SizedBox(height: RitmaSpacing.sm),
              AsyncStateView<List<FacilityVisitModel>>(
                value: visitsAsync,
                isEmpty: (visits) => visits.isEmpty,
                emptyTitle: 'No gym visits yet',
                emptyMessage: 'Present your rotating QR pass at reception to record a visit.',
                onRetry: () => ref.invalidate(memberVisitsProvider),
                data: (visits) {
                  final timeFmt = DateFormat.MMMd().add_jm();
                  return Column(
                    children: visits
                        .map(
                          (visit) => Padding(
                            padding: const EdgeInsets.only(
                              bottom: RitmaSpacing.xs,
                            ),
                            child: Card(
                              child: ListTile(
                                leading: Icon(
                                  visit.checkInMethod == 'qr'
                                      ? Icons.qr_code_scanner
                                      : Icons.badge_outlined,
                                ),
                                title: Text(
                                  timeFmt.format(visit.checkedInAt.toLocal()),
                                ),
                                subtitle: Text(
                                  visit.checkedOutAt != null
                                      ? 'Checked out at ${DateFormat.jm().format(visit.checkedOutAt!.toLocal())}'
                                      : 'Currently checked in',
                                ),
                                trailing: RitmaStatusPill(
                                  label: visit.checkInMethod.toUpperCase(),
                                  tone: visit.overrideReason != null
                                      ? RitmaPillTone.warning
                                      : RitmaPillTone.success,
                                ),
                              ),
                            ),
                          ),
                        )
                        .toList(),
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

class _MemberEntitlementsAndLedgerSection extends ConsumerWidget {
  const _MemberEntitlementsAndLedgerSection({required this.walletAsync});

  final AsyncValue<MemberWalletSnapshot> walletAsync;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final packages =
        ref.watch(orgPackagesProvider).asData?.value ?? const <PackageModel>[];
    final pkgNames = <String, String>{for (final p in packages) p.id: p.name};
    final dateFmt = DateFormat.yMMMd();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const RitmaSectionHeader(
          title: 'Active Memberships & Credit Ledger',
          subtitle: 'Packages, expiry dates, and credit transactions',
        ),
        const SizedBox(height: RitmaSpacing.sm),
        AsyncStateView<MemberWalletSnapshot>(
          value: walletAsync,
          data: (wallet) {
            if (wallet.subscriptions.isEmpty && wallet.ledgerEntries.isEmpty) {
              return const Card(
                child: Padding(
                  padding: EdgeInsets.all(RitmaSpacing.md),
                  child: Text('No memberships or credit history yet.'),
                ),
              );
            }
            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                ...wallet.subscriptions.map(
                  (sub) => Card(
                    margin: const EdgeInsets.only(bottom: RitmaSpacing.xs),
                    child: ListTile(
                      leading: const Icon(Icons.card_membership_outlined),
                      title: Text(pkgNames[sub.packageId] ?? 'Membership'),
                      subtitle: Text(
                        'Valid until: ${sub.endsAt != null ? dateFmt.format(sub.endsAt!.toLocal()) : 'No expiry'}',
                      ),
                      trailing: RitmaStatusPill(
                        label: sub.status.name.toUpperCase(),
                        tone: sub.status == SubscriptionStatus.active
                            ? RitmaPillTone.success
                            : RitmaPillTone.warning,
                      ),
                    ),
                  ),
                ),
                if (wallet.ledgerEntries.isNotEmpty) ...[
                  const SizedBox(height: RitmaSpacing.sm),
                  Text(
                    'Recent Credit Ledger',
                    style: Theme.of(context).textTheme.titleSmall,
                  ),
                  const SizedBox(height: RitmaSpacing.xs),
                  ...wallet.ledgerEntries.take(8).map((entry) {
                    final isPositive = entry.delta >= 0;
                    return Card(
                      margin: const EdgeInsets.only(bottom: RitmaSpacing.xs),
                      child: ListTile(
                        dense: true,
                        leading: Icon(
                          isPositive
                              ? Icons.add_circle_outline
                              : Icons.remove_circle_outline,
                        ),
                        title: Text(
                          '${isPositive ? '+' : ''}${entry.delta} ${entry.creditType.label}',
                        ),
                        subtitle: Text(
                          '${(entry.reason ?? '').isNotEmpty ? entry.reason! : entry.entryType.name} • ${dateFmt.format(entry.createdAt.toLocal())}',
                        ),
                      ),
                    );
                  }),
                ],
              ],
            );
          },
        ),
      ],
    );
  }
}
