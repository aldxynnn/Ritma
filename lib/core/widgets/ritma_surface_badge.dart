import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app/url_strategy_stub.dart'
    if (dart.library.js_interop) '../../app/url_strategy_web.dart';
import '../config/app_env_provider.dart';
import '../theme/ritma_colors.dart';
import '../theme/ritma_spacing.dart';

/// Displays an explicit, unmistakable banner whenever non-production Demo
/// Sandbox mode is active without live Supabase credentials.
class RitmaSurfaceBadge extends ConsumerWidget {
  const RitmaSurfaceBadge({super.key, this.inline = false});
  final bool inline;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final env = ref.watch(appEnvProvider);
    final isDemoSandbox =
        !env.isProduction && env.enableDemoMode && !env.hasSupabaseConfig;

    if (!isDemoSandbox) {
      return const SizedBox.shrink();
    }

    return Container(
      width: inline ? null : double.infinity,
      margin: inline ? const EdgeInsets.only(right: 16) : null,
      padding: const EdgeInsets.symmetric(
        horizontal: RitmaSpacing.md,
        vertical: RitmaSpacing.xs,
      ),
      decoration: BoxDecoration(
        color: RitmaColors.obsidian,
        borderRadius: inline ? BorderRadius.circular(24) : null,
        border: inline
            ? Border.all(color: RitmaColors.darkBorder)
            : Border(
                bottom: BorderSide(
                  color: Theme.of(context).colorScheme.outline,
                ),
              ),
      ),
      child: Row(
        mainAxisSize: inline ? MainAxisSize.min : MainAxisSize.max,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const Icon(
            Icons.science_outlined,
            size: 16,
            color: RitmaColors.electricLime,
          ),
          const SizedBox(width: RitmaSpacing.xs),
          Flexible(
            child: Text(
              env.localPreview
                  ? 'LOCAL DEMO  /  Sample data only'
                  : 'DEMO SANDBOX MODE   /   Local data only',
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                color: RitmaColors.electricLime,
                fontWeight: FontWeight.w700,
                letterSpacing: .85,
                fontSize: 10,
              ),
              textAlign: TextAlign.center,
            ),
          ),
          if (env.localPreview)
            const IconButton(
              tooltip: 'Exit demo and sign in',
              onPressed: openCloudLogin,
              icon: Icon(
                Icons.logout,
                color: RitmaColors.electricLime,
                size: 18,
              ),
            ),
        ],
      ),
    );
  }
}
