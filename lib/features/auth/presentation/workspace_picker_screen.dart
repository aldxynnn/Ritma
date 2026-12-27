import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/router/app_routes.dart';
import '../../../core/theme/ritma_colors.dart';
import '../../../core/theme/ritma_spacing.dart';
import '../../../core/theme/theme_mode_provider.dart';
import '../../../core/widgets/async_state_view.dart';
import '../../../core/widgets/ritma_brand.dart';
import '../../../core/widgets/ritma_section_header.dart';
import '../../../core/widgets/ritma_status_pill.dart';
import '../../../core/widgets/ritma_surface_badge.dart';
import '../../organizations/presentation/create_organization_sheet.dart';
import '../application/auth_providers.dart';
import '../domain/auth_session_state.dart';
import '../domain/workspace_context.dart';

class WorkspacePickerScreen extends ConsumerStatefulWidget {
  const WorkspacePickerScreen({super.key});

  @override
  ConsumerState<WorkspacePickerScreen> createState() =>
      _WorkspacePickerScreenState();
}

class _WorkspacePickerScreenState extends ConsumerState<WorkspacePickerScreen> {
  final _tokenController = TextEditingController();
  bool _submittingToken = false;
  String? _tokenFeedback;

  @override
  void dispose() {
    _tokenController.dispose();
    super.dispose();
  }

  void _selectWorkspace(WorkspaceContext workspace) {
    ref.read(activeWorkspaceProvider.notifier).select(workspace);
    context.go(AppRoutes.defaultRouteForWorkspace(workspace));
  }

  Future<void> _redeemToken({required bool isStaffInvite}) async {
    final token = _tokenController.text.trim();
    if (token.isEmpty) {
      setState(() => _tokenFeedback = 'Enter a valid invitation token.');
      return;
    }

    setState(() {
      _submittingToken = true;
      _tokenFeedback = null;
    });

    final notifier = ref.read(authControllerProvider.notifier);
    final result = isStaffInvite
        ? await notifier.acceptInvitation(token)
        : await notifier.claimMemberProfile(token);

    if (!mounted) {
      return;
    }

    result.when(
      success: (_) {
        _tokenController.clear();
        setState(() {
          _submittingToken = false;
          _tokenFeedback = 'Access activated!';
        });
      },
      failure: (failure) {
        setState(() {
          _submittingToken = false;
          _tokenFeedback = failure.message;
        });
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final authAsync = ref.watch(authControllerProvider);
    final activeWorkspace = ref.watch(activeWorkspaceProvider);

    final theme = Theme.of(context);
    final wide = MediaQuery.sizeOf(context).width >= 960;
    return Scaffold(
      body: SafeArea(
        child: Row(
          children: [
            if (wide)
              const Expanded(flex: 4, child: _WorkspaceCover(wide: true)),
            Expanded(
              flex: 6,
              child: Column(
                children: [
                  Padding(
                    padding: EdgeInsets.fromLTRB(wide ? 32 : 16, 10, 12, 10),
                    child: Row(
                      children: [
                        Expanded(
                          child: Text(
                            'Select Workspace',
                            style: theme.textTheme.titleMedium,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        const ThemeModeToggleButton(),
                        IconButton(
                          tooltip: 'Refresh Workspaces',
                          onPressed: () => ref
                              .read(authControllerProvider.notifier)
                              .refreshWorkspaces(),
                          icon: const Icon(Icons.refresh),
                        ),
                        IconButton(
                          tooltip: 'Sign Out',
                          onPressed: () => ref
                              .read(authControllerProvider.notifier)
                              .signOut(),
                          icon: const Icon(Icons.logout),
                        ),
                      ],
                    ),
                  ),
                  const RitmaSurfaceBadge(),
                  Expanded(
                    child: AsyncStateView<AuthSessionState>(
                      value: authAsync,
                      onRetry: () => ref.invalidate(authControllerProvider),
                      data: (session) {
                        if (session is! AuthenticatedSession) {
                          return const SizedBox.shrink();
                        }

                        final opsContexts = session.workspaces
                            .where((w) => w.isOperationsSurface)
                            .toList();
                        final memberContexts = session.workspaces
                            .where((w) => !w.isOperationsSurface)
                            .toList();

                        return SingleChildScrollView(
                          child: Center(
                            child: ConstrainedBox(
                              constraints: const BoxConstraints(maxWidth: 780),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  if (!wide) const _WorkspaceCover(wide: false),
                                  Padding(
                                    padding: EdgeInsets.all(wide ? 32 : 16),
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.stretch,
                                      children: [
                                        Wrap(
                                          alignment: WrapAlignment.spaceBetween,
                                          crossAxisAlignment:
                                              WrapCrossAlignment.center,
                                          spacing: 12,
                                          runSpacing: 12,
                                          children: [
                                            Column(
                                              crossAxisAlignment:
                                                  CrossAxisAlignment.start,
                                              children: [
                                                Text(
                                                  'Signed in as',
                                                  style:
                                                      theme.textTheme.bodySmall,
                                                ),
                                                Text(
                                                  session
                                                          .profile
                                                          .fullName
                                                          .isNotEmpty
                                                      ? session.profile.fullName
                                                      : session.user.email,
                                                  style: theme
                                                      .textTheme
                                                      .titleLarge,
                                                ),
                                              ],
                                            ),
                                            OutlinedButton.icon(
                                              onPressed: () async {
                                                final orgId =
                                                    await showModalBottomSheet<
                                                      String
                                                    >(
                                                      context: context,
                                                      isScrollControlled: true,
                                                      builder: (_) =>
                                                          const CreateOrganizationSheet(),
                                                    );
                                                if (orgId != null &&
                                                    context.mounted) {
                                                  final ws = ref.read(
                                                    activeWorkspaceProvider,
                                                  );
                                                  if (ws != null) {
                                                    context.go(
                                                      AppRoutes.defaultRouteForWorkspace(
                                                        ws,
                                                      ),
                                                    );
                                                  }
                                                }
                                              },
                                              icon: const Icon(
                                                Icons.add_business_outlined,
                                                size: 18,
                                              ),
                                              label: const Text(
                                                'Create Organization',
                                              ),
                                            ),
                                          ],
                                        ),
                                        const SizedBox(height: 26),
                                        if (session.workspaces.isEmpty) ...[
                                          Card(
                                            child: Padding(
                                              padding: const EdgeInsets.all(
                                                RitmaSpacing.lg,
                                              ),
                                              child: Column(
                                                crossAxisAlignment:
                                                    CrossAxisAlignment.start,
                                                children: [
                                                  const RitmaStatusPill(
                                                    label: 'No Active Organization Yet',
                                                    icon: Icons
                                                        .domain_add_outlined,
                                                    tone: RitmaPillTone.neutral,
                                                  ),
                                                  const SizedBox(
                                                    height: RitmaSpacing.sm,
                                                  ),
                                                  Text(
                                                    'Create a Fitness Business or Join via Token',
                                                    style: Theme.of(context)
                                                        .textTheme
                                                        .titleMedium,
                                                  ),
                                                  const SizedBox(
                                                    height: RitmaSpacing.xs,
                                                  ),
                                                  Text(
                                                    'Create a new gym or studio organization above, or accept a staff invitation / member pass claim token below.',
                                                    style: Theme.of(context)
                                                        .textTheme
                                                        .bodySmall,
                                                  ),
                                                ],
                                              ),
                                            ),
                                          ),
                                          const SizedBox(
                                            height: RitmaSpacing.lg,
                                          ),
                                        ],
                                        if (opsContexts.isNotEmpty) ...[
                                          const RitmaSectionHeader(
                                            title: 'Operations Workspaces',
                                            subtitle: 'Staff, instructor, manager, and owner consoles',
                                          ),
                                          const SizedBox(
                                            height: RitmaSpacing.sm,
                                          ),
                                          ...opsContexts.map(
                                            (ws) => Padding(
                                              padding: const EdgeInsets.only(
                                                bottom: RitmaSpacing.sm,
                                              ),
                                              child: _WorkspaceCard(
                                                workspace: ws,
                                                isSelected:
                                                    activeWorkspace
                                                        ?.contextKey ==
                                                    ws.contextKey,
                                                onTap: () =>
                                                    _selectWorkspace(ws),
                                              ),
                                            ),
                                          ),
                                          const SizedBox(
                                            height: RitmaSpacing.md,
                                          ),
                                        ],
                                        if (memberContexts.isNotEmpty) ...[
                                          const RitmaSectionHeader(
                                            title: 'Member Passes',
                                            subtitle: 'Personal gym memberships, QR check-in, and class bookings',
                                          ),
                                          const SizedBox(
                                            height: RitmaSpacing.sm,
                                          ),
                                          ...memberContexts.map(
                                            (ws) => Padding(
                                              padding: const EdgeInsets.only(
                                                bottom: RitmaSpacing.sm,
                                              ),
                                              child: _WorkspaceCard(
                                                workspace: ws,
                                                isSelected:
                                                    activeWorkspace
                                                        ?.contextKey ==
                                                    ws.contextKey,
                                                onTap: () =>
                                                    _selectWorkspace(ws),
                                              ),
                                            ),
                                          ),
                                          const SizedBox(
                                            height: RitmaSpacing.md,
                                          ),
                                        ],
                                        Card(
                                          child: Padding(
                                            padding: const EdgeInsets.all(
                                              RitmaSpacing.md,
                                            ),
                                            child: Column(
                                              crossAxisAlignment:
                                                  CrossAxisAlignment.stretch,
                                              children: [
                                                const RitmaSectionHeader(
                                                  title: 'Redeem Invite or Claim Token',
                                                  subtitle: 'Join an organization as staff or link an existing member profile',
                                                ),
                                                const SizedBox(
                                                  height: RitmaSpacing.sm,
                                                ),
                                                TextField(
                                                  controller: _tokenController,
                                                  decoration:
                                                      const InputDecoration(
                                                        labelText: 'Invitation or Claim Token',
                                                        prefixIcon: Icon(
                                                          Icons.key_outlined,
                                                        ),
                                                      ),
                                                ),
                                                if (_tokenFeedback != null) ...[
                                                  const SizedBox(
                                                    height: RitmaSpacing.xs,
                                                  ),
                                                  Text(
                                                    _tokenFeedback!,
                                                    style: Theme.of(context)
                                                        .textTheme
                                                        .bodySmall,
                                                  ),
                                                ],
                                                const SizedBox(
                                                  height: RitmaSpacing.sm,
                                                ),
                                                Wrap(
                                                  spacing: RitmaSpacing.sm,
                                                  runSpacing: RitmaSpacing.sm,
                                                  children: [
                                                    FilledButton.icon(
                                                      onPressed:
                                                          _submittingToken
                                                          ? null
                                                          : () => _redeemToken(
                                                              isStaffInvite:
                                                                  true,
                                                            ),
                                                      icon: const Icon(
                                                        Icons.work_outline,
                                                        size: 18,
                                                      ),
                                                      label: const Text(
                                                        'Accept Staff Invite',
                                                      ),
                                                    ),
                                                    OutlinedButton.icon(
                                                      onPressed:
                                                          _submittingToken
                                                          ? null
                                                          : () => _redeemToken(
                                                              isStaffInvite:
                                                                  false,
                                                            ),
                                                      icon: const Icon(
                                                        Icons
                                                            .qr_code_2_outlined,
                                                        size: 18,
                                                      ),
                                                      label: const Text(
                                                        'Claim Member Pass',
                                                      ),
                                                    ),
                                                  ],
                                                ),
                                              ],
                                            ),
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
                      },
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _WorkspaceCover extends StatelessWidget {
  const _WorkspaceCover({required this.wide});
  final bool wide;
  @override
  Widget build(BuildContext context) {
    final heading = FittedBox(
      fit: BoxFit.scaleDown,
      alignment: Alignment.centerLeft,
      child: Text.rich(
        const TextSpan(
          text: 'CHOOSE YOUR\n',
          children: [
            TextSpan(
              text: 'WORKSPACE.',
              style: TextStyle(color: RitmaColors.electricLime),
            ),
          ],
        ),
        style: TextStyle(
          fontFamily: 'Anton',
          fontSize: wide ? 88 : 40,
          color: Colors.white,
          height: 1.05,
          letterSpacing: -.8,
        ),
      ),
    );
    return DecoratedBox(
      decoration: BoxDecoration(
        image: DecorationImage(
          image: const AssetImage(ClubImages.training),
          fit: BoxFit.cover,
          alignment: wide
              ? const Alignment(.47, -.7)
              : const Alignment(0, -.82),
        ),
      ),
      child: Container(
        padding: EdgeInsets.all(wide ? 38 : 20),
        decoration: BoxDecoration(
          gradient: wide
              ? const LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [Colors.black54, Colors.transparent, Colors.black87],
                  stops: [0, .36, 1],
                )
              : const LinearGradient(
                  colors: [Colors.black87, Colors.transparent],
                ),
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            RitmaBrand(size: wide ? 30 : 19, onPhoto: true),
            SizedBox(height: wide ? 10 : 24),
            if (wide)
              Flexible(
                child: Align(alignment: Alignment.bottomLeft, child: heading),
              )
            else
              heading,
          ],
        ),
      ),
    );
  }
}

class _WorkspaceCard extends StatelessWidget {
  const _WorkspaceCard({
    required this.workspace,
    required this.isSelected,
    required this.onTap,
  });

  final WorkspaceContext workspace;
  final bool isSelected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final isOps = workspace.isOperationsSurface;
    final colors = Theme.of(context).colorScheme;
    return Card(
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: isSelected ? colors.primary : colors.outline),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(RitmaRadius.lg),
        child: Padding(
          padding: const EdgeInsets.all(RitmaSpacing.md),
          child: Row(
            children: [
              CircleAvatar(
                backgroundColor: isOps
                    ? RitmaColors.electricLime
                    : colors.secondaryContainer,
                child: Icon(
                  isOps
                      ? switch (workspace.roleCode) {
                          'org_owner' => Icons.domain_outlined,
                          'instructor' => Icons.event_available,
                          'branch_manager' => Icons.storefront_outlined,
                          'trainer' => Icons.fitness_center,
                          _ => Icons.admin_panel_settings_outlined,
                        }
                      : Icons.badge_outlined,
                  color: isOps
                      ? RitmaColors.obsidian
                      : Theme.of(context).colorScheme.onSecondaryContainer,
                ),
              ),
              const SizedBox(width: RitmaSpacing.md),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      workspace.roleDisplayName,
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 3),
                    Text(
                      [
                        workspace.organizationName,
                        workspace.scopeLabel,
                      ].join('  /  '),
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    if (isSelected) const SizedBox(height: 6),
                    if (isSelected)
                      const RitmaStatusPill(
                        label: 'Active',
                        icon: Icons.check_circle_outline,
                        tone: RitmaPillTone.success,
                      ),
                  ],
                ),
              ),
              Icon(
                Icons.north_east_rounded,
                size: 19,
                color: colors.onSurfaceVariant,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
