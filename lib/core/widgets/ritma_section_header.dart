import 'package:flutter/material.dart';

import '../theme/ritma_spacing.dart';

class RitmaSectionHeader extends StatelessWidget {
  const RitmaSectionHeader({
    required this.title,
    super.key,
    this.subtitle,
    this.trailing,
    this.page = false,
  });

  final String title;
  final bool page;
  final String? subtitle;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final heading = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: page
              ? TextStyle(
                  fontFamily: 'Anton',
                  fontSize: MediaQuery.sizeOf(context).width < 600 ? 26 : 34,
                  height: 1.2,
                  letterSpacing: .05,
                  color: theme.colorScheme.onSurface,
                )
              : theme.textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.w800,
                  letterSpacing: -.38,
                ),
        ),
        if (subtitle != null) ...[
          const SizedBox(height: RitmaSpacing.xxs),
          Text(subtitle!, style: theme.textTheme.bodySmall),
        ],
      ],
    );
    if (trailing == null) return heading;
    return LayoutBuilder(
      builder: (context, box) {
        if (box.maxWidth < 395 && trailing is! IconButton) {
          return Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [heading, const SizedBox(height: 8), trailing!],
          );
        }
        return Row(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            Expanded(child: heading),
            const SizedBox(width: RitmaSpacing.sm),
            ConstrainedBox(
              constraints: BoxConstraints(maxWidth: box.maxWidth * .52),
              child: trailing!,
            ),
          ],
        );
      },
    );
  }
}
