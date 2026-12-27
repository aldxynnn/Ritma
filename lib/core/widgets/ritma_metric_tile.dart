import 'package:flutter/material.dart';

import '../theme/ritma_colors.dart';

/// Editorial Kinetic KPI card with tabular figures, accent badge, and hairline border.
class RitmaMetricTile extends StatelessWidget {
  const RitmaMetricTile({
    required this.label,
    required this.value,
    super.key,
    this.caption,
    this.icon,
    this.highlighted = false,
  });

  final String label;
  final String value;
  final String? caption;
  final IconData? icon;
  final bool highlighted;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final ink = highlighted ? RitmaColors.obsidian : colors.onSurface;
    final secondary = highlighted
        ? RitmaColors.charcoal
        : colors.onSurfaceVariant;
    return Card(
      color: highlighted
          ? RitmaColors.electricLime
          : colors.surfaceContainerHighest,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(
          color: highlighted ? RitmaColors.electricLime : colors.outline,
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.all(15),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    label,
                    style: theme.textTheme.bodySmall?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: ink,
                    ),
                  ),
                ),
                if (icon != null) ...[
                  const SizedBox(width: 4),
                  Icon(icon, size: 18, color: secondary),
                ],
              ],
            ),
            const SizedBox(height: 12),
            FittedBox(
              fit: BoxFit.scaleDown,
              alignment: Alignment.centerLeft,
              child: Text(
                value,
                style: TextStyle(
                  fontFamily: 'Anton',
                  fontSize: 34,
                  height: 1.2,
                  color: ink,
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
            ),
            if (caption != null) ...[
              const SizedBox(height: 6),
              Text(
                caption!,
                style: theme.textTheme.bodySmall?.copyWith(color: secondary),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
