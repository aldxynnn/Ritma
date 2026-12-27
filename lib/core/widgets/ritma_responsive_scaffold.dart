import 'package:flutter/material.dart';

import '../theme/ritma_colors.dart';
import 'ritma_brand.dart';
import 'ritma_surface_badge.dart';

class RitmaNavDestination {
  const RitmaNavDestination({
    required this.label,
    required this.icon,
    required this.selectedIcon,
  });

  final String label;
  final IconData icon;
  final IconData selectedIcon;
}

/// Adaptive navigation scaffold supporting compact phone bottom bars (`< 600dp`),
/// tablet compact rails (`600-999dp`), and desktop/web extended rails (`>= 1000dp`).
class RitmaResponsiveScaffold extends StatelessWidget {
  const RitmaResponsiveScaffold({
    required this.destinations,
    required this.selectedIndex,
    required this.onSelectIndex,
    required this.body,
    super.key,
    this.appBarTitle,
    this.appBarActions,
    this.railHeader,
  });

  final List<RitmaNavDestination> destinations;
  final int selectedIndex;
  final ValueChanged<int> onSelectIndex;
  final Widget body;
  final Widget? appBarTitle;
  final List<Widget>? appBarActions;
  final Widget? railHeader;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final index = selectedIndex.clamp(0, destinations.length - 1);
    return LayoutBuilder(
      builder: (context, box) {
        final phone = box.maxWidth < 600;
        final expanded = box.maxWidth >= 1000;
        final inlineDemo =
            box.maxWidth >= 1100 &&
            MediaQuery.textScalerOf(context).scale(14) < 18;
        final content = Column(
          children: [
            Material(
              color: colors.surface,
              child: Padding(
                padding: EdgeInsets.symmetric(
                  horizontal: phone ? 12 : 24,
                  vertical: phone ? 8 : 14,
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: DefaultTextStyle(
                        style: Theme.of(context).textTheme.titleMedium!
                            .copyWith(fontSize: phone ? 15 : 18),
                        child: appBarTitle ?? const SizedBox.shrink(),
                      ),
                    ),
                    if (inlineDemo) const RitmaSurfaceBadge(inline: true),
                    ...?appBarActions,
                  ],
                ),
              ),
            ),
            if (!inlineDemo)
              const RitmaSurfaceBadge()
            else
              const Divider(height: 1),
            Expanded(child: body),
          ],
        );
        return Scaffold(
          body: SafeArea(
            bottom: false,
            child: phone
                ? content
                : Row(
                    children: [
                      _Sidebar(
                        destinations: destinations,
                        index: index,
                        expanded: expanded,
                        footer: railHeader,
                        onSelect: onSelectIndex,
                      ),
                      const VerticalDivider(width: 1),
                      Expanded(child: content),
                    ],
                  ),
          ),
          bottomNavigationBar: !phone || destinations.length < 2
              ? null
              : DecoratedBox(
                  decoration: BoxDecoration(
                    border: Border(top: BorderSide(color: colors.outline)),
                  ),
                  child: NavigationBar(
                    height: 68,
                    selectedIndex: index,
                    onDestinationSelected: onSelectIndex,
                    destinations: [
                      for (final d in destinations)
                        NavigationDestination(
                          icon: Icon(d.icon, size: 22),
                          selectedIcon: Icon(
                            d.selectedIcon,
                            size: 22,
                            color: RitmaColors.obsidian,
                          ),
                          label: d.label,
                        ),
                    ],
                  ),
                ),
        );
      },
    );
  }
}

class _Sidebar extends StatelessWidget {
  const _Sidebar({
    required this.destinations,
    required this.index,
    required this.expanded,
    required this.onSelect,
    this.footer,
  });
  final List<RitmaNavDestination> destinations;
  final int index;
  final bool expanded;
  final ValueChanged<int> onSelect;
  final Widget? footer;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Material(
      color: colors.surfaceContainerHighest,
      child: SizedBox(
        width: expanded ? 222 : 76,
        child: SafeArea(
          top: false,
          child: CustomScrollView(
            primary: false,
            slivers: [
              SliverPadding(
                padding: EdgeInsets.symmetric(horizontal: expanded ? 14 : 10),
                sliver: SliverList.list(
                  children: [
                    SizedBox(
                      height: 92,
                      child: Padding(
                        padding: EdgeInsets.only(left: expanded ? 12 : 0),
                        child: Align(
                          alignment: expanded
                              ? Alignment.centerLeft
                              : Alignment.center,
                          child: RitmaBrand(
                            size: expanded ? 28 : 24,
                            markOnly: !expanded,
                          ),
                        ),
                      ),
                    ),
                    const Divider(height: 1),
                    const SizedBox(height: 24),
                    for (final (i, d) in destinations.indexed)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 6),
                        child: Semantics(
                          selected: i == index,
                          button: true,
                          child: Tooltip(
                            message: expanded ? '' : d.label,
                            child: Material(
                              color: i == index
                                  ? RitmaColors.electricLime
                                  : Colors.transparent,
                              borderRadius: BorderRadius.circular(14),
                              child: InkWell(
                                borderRadius: BorderRadius.circular(14),
                                onTap: () => onSelect(i),
                                child: Padding(
                                  padding: EdgeInsets.symmetric(
                                    vertical: 15,
                                    horizontal: expanded ? 15 : 0,
                                  ),
                                  child: Row(
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    children: [
                                      Icon(
                                        i == index ? d.selectedIcon : d.icon,
                                        size: 21,
                                        color: i == index
                                            ? RitmaColors.obsidian
                                            : colors.onSurfaceVariant,
                                      ),
                                      if (expanded) ...[
                                        const SizedBox(width: 13),
                                        Expanded(
                                          child: Text(
                                            d.label,
                                            style: TextStyle(
                                              fontSize: 14,
                                              fontWeight: i == index
                                                  ? FontWeight.w800
                                                  : FontWeight.w600,
                                              color: i == index
                                                  ? RitmaColors.obsidian
                                                  : colors.onSurface,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ],
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              if (expanded && footer != null)
                SliverFillRemaining(
                  hasScrollBody: false,
                  child: Align(
                    alignment: Alignment.bottomLeft,
                    child: Padding(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [const Divider(height: 32), footer!],
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
