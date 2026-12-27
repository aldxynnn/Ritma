import 'package:flutter/material.dart';

import '../../../core/theme/ritma_colors.dart';
import '../../../core/theme/theme_mode_provider.dart';
import '../../../core/widgets/ritma_brand.dart';
import '../../../core/widgets/ritma_surface_badge.dart';

export '../../../core/widgets/ritma_brand.dart' show ClubImages;

class AuthLayout extends StatelessWidget {
  const AuthLayout({
    required this.onBack,
    required this.backLabel,
    required this.title,
    required this.subtitle,
    required this.headline,
    required this.accent,
    required this.photo,
    required this.child,
    super.key,
  });

  final VoidCallback onBack;
  final String backLabel, title, subtitle, headline, accent, photo;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final formTheme = theme.copyWith(
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: RitmaColors.electricLime,
          foregroundColor: RitmaColors.obsidian,
          minimumSize: const Size(64, 52),
          textStyle: theme.textTheme.titleSmall?.copyWith(
            fontWeight: FontWeight.w800,
          ),
          shape: const StadiumBorder(),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: colors.onSurface,
          minimumSize: const Size(64, 48),
          side: BorderSide(color: colors.outline),
          shape: const StadiumBorder(),
        ),
      ),
      inputDecorationTheme: theme.inputDecorationTheme.copyWith(
        errorMaxLines: 3,
        prefixIconColor: colors.onSurfaceVariant,
      ),
      chipTheme: theme.chipTheme.copyWith(
        shape: const StadiumBorder(),
        labelStyle: theme.textTheme.labelMedium?.copyWith(
          color: colors.onSurface,
        ),
        side: BorderSide(color: colors.outline),
        backgroundColor: colors.surfaceContainerHighest,
      ),
    );
    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            const RitmaSurfaceBadge(),
            Expanded(
              child: LayoutBuilder(
                builder: (context, box) {
                  final wide = box.maxWidth >= 760;
                  final cover = _AuthCover(
                    photo: photo,
                    headline: headline,
                    accent: accent,
                    title: title,
                    wide: wide,
                    onBack: onBack,
                    backLabel: backLabel,
                  );
                  final form = ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 492),
                    child: Padding(
                      padding: EdgeInsets.symmetric(
                        horizontal: box.maxWidth < 400 ? 20 : 28,
                        vertical: 22,
                      ),
                      child: Reveal(
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            if (wide) ...[
                              Align(
                                alignment: Alignment.centerLeft,
                                child: Container(
                                  width: 42,
                                  height: 4,
                                  color: colors.primary,
                                ),
                              ),
                              const SizedBox(height: 16),
                              _Title(title),
                              const SizedBox(height: 8),
                            ],
                            if (subtitle.isNotEmpty) ...[
                              Text(
                                subtitle,
                                style: theme.textTheme.bodyMedium?.copyWith(
                                  color: colors.onSurfaceVariant,
                                ),
                              ),
                              const SizedBox(height: 22),
                            ],
                            Theme(
                              data: formTheme,
                              child: AutofillGroup(child: child),
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                  final scroll = SingleChildScrollView(
                    keyboardDismissBehavior:
                        ScrollViewKeyboardDismissBehavior.onDrag,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        if (!wide)
                          SizedBox(
                            height: (MediaQuery.sizeOf(context).height * .26)
                                .clamp(166.0, 255.0),
                            child: cover,
                          ),
                        Center(child: form),
                      ],
                    ),
                  );
                  if (!wide) return scroll;
                  return Row(
                    children: [
                      Expanded(child: cover),
                      SizedBox(
                        width: (box.maxWidth * .45).clamp(418.0, 720.0),
                        child: Center(child: scroll),
                      ),
                    ],
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _Title extends StatelessWidget {
  const _Title(this.title, {this.onPhoto = false});
  final String title;
  final bool onPhoto;

  @override
  Widget build(BuildContext context) => Semantics(
    header: true,
    child: Text(
      title,
      style: TextStyle(
        fontFamily: 'Anton',
        fontSize: onPhoto ? 42 : 48,
        height: 1.15,
        color: onPhoto ? Colors.white : Theme.of(context).colorScheme.onSurface,
      ),
    ),
  );
}

class _AuthCover extends StatelessWidget {
  const _AuthCover({
    required this.photo,
    required this.headline,
    required this.accent,
    required this.title,
    required this.wide,
    required this.onBack,
    required this.backLabel,
  });
  final String photo, headline, accent, title, backLabel;
  final bool wide;
  final VoidCallback onBack;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(
        color: RitmaColors.obsidian,
        image: DecorationImage(
          image: AssetImage(photo),
          fit: BoxFit.cover,
          alignment: wide ? const Alignment(.38, 0) : const Alignment(0, -.45),
        ),
      ),
      child: DecoratedBox(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [Colors.black54, Colors.transparent, Color(0xEB080A09)],
            stops: [0, .36, 1],
          ),
        ),
        child: Padding(
          padding: EdgeInsets.all(wide ? 28 : 12),
          child: Column(
            children: [
              IconButtonTheme(
                data: IconButtonThemeData(
                  style: IconButton.styleFrom(
                    foregroundColor: Colors.white,
                    backgroundColor: Colors.black45,
                    side: const BorderSide(color: Colors.white30),
                  ),
                ),
                child: Row(
                  children: [
                    IconButton(
                      tooltip: backLabel,
                      onPressed: onBack,
                      icon: const Icon(Icons.arrow_back),
                    ),
                    const SizedBox(width: 14),
                    RitmaBrand(onPhoto: true, size: wide ? 28 : 21),
                    const Spacer(),
                    const ThemeModeToggleButton(),
                  ],
                ),
              ),
              Expanded(
                child: Container(
                  alignment: Alignment.bottomLeft,
                  padding: EdgeInsets.all(wide ? 14 : 8),
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    alignment: Alignment.bottomLeft,
                    child: wide
                        ? Text.rich(
                            TextSpan(
                              text: '$headline\n',
                              children: [
                                TextSpan(
                                  text: accent,
                                  style: const TextStyle(
                                    color: RitmaColors.electricLime,
                                  ),
                                ),
                              ],
                            ),
                            style: const TextStyle(
                              fontFamily: 'Anton',
                              fontSize: 112,
                              height: 1.06,
                              color: Colors.white,
                            ),
                          )
                        : _Title(title, onPhoto: true),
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

class AuthAction extends StatelessWidget {
  const AuthAction({
    required this.label,
    required this.busy,
    required this.onSubmit,
    super.key,
  });
  final String label;
  final bool busy;
  final VoidCallback onSubmit;

  @override
  Widget build(BuildContext context) => FilledButton(
    onPressed: busy ? null : onSubmit,
    child: busy
        ? SizedBox.square(
            dimension: 20,
            child: CircularProgressIndicator(
              strokeWidth: 2,
              semanticsLabel: label,
            ),
          )
        : Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Flexible(child: Text(label)),
              const SizedBox(width: 12),
              const Icon(Icons.arrow_forward, size: 20),
            ],
          ),
  );
}
