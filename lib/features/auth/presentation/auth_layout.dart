import 'package:flutter/material.dart';

import '../../../core/theme/theme_mode_provider.dart';
import '../../../core/widgets/ritma_brand.dart';
import '../../../core/widgets/ritma_surface_badge.dart';

export '../../../core/widgets/ritma_brand.dart' show ClubImages;

class AuthLayout extends StatelessWidget {
  const AuthLayout({
    required this.onBack,
    required this.backLabel,
    required this.child,
    this.photo = ClubImages.studio,
    super.key,
  });
  final VoidCallback onBack;
  final String backLabel;
  final Widget child;
  final String photo;

  @override
  Widget build(BuildContext context) {
    final authCard = ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 458),
      child: Reveal(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  IconButton(
                    tooltip: backLabel,
                    onPressed: onBack,
                    icon: const Icon(Icons.arrow_back),
                  ),
                  const SizedBox(width: 10),
                  const RitmaBrand(size: 22),
                  const Spacer(),
                  const ThemeModeToggleButton(),
                ],
              ),
              const SizedBox(height: 28),
              child,
            ],
          ),
        ),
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
                  final wide = box.maxWidth >= 900;
                  return Row(
                    children: [
                      if (wide)
                        Expanded(
                          child: Padding(
                            padding: const EdgeInsets.all(16),
                            child: ClipRRect(
                              borderRadius: BorderRadius.circular(24),
                              child: Stack(
                                fit: StackFit.expand,
                                children: [
                                  Image.asset(
                                    photo,
                                    fit: BoxFit.cover,
                                    alignment: const Alignment(.44, 0),
                                  ),
                                  const DecoratedBox(
                                    decoration: BoxDecoration(
                                      gradient: LinearGradient(
                                        begin: Alignment.topCenter,
                                        end: Alignment.bottomCenter,
                                        colors: [
                                          Colors.transparent,
                                          Colors.black87,
                                        ],
                                        stops: [.32, 1],
                                      ),
                                    ),
                                  ),
                                  const Positioned(
                                    left: 38,
                                    right: 24,
                                    bottom: 42,
                                    child: FittedBox(
                                      fit: BoxFit.scaleDown,
                                      alignment: Alignment.centerLeft,
                                      child: Text(
                                        'One platform.\nEvery fitness business.',
                                        style: TextStyle(
                                          fontFamily: 'Anton',
                                          fontSize: 56,
                                          height: 1.14,
                                          color: Colors.white,
                                        ),
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),
                      SizedBox(
                        width: wide
                            ? (box.maxWidth * .43).clamp(466.0, 680.0)
                            : box.maxWidth,
                        child: Center(
                          child: SingleChildScrollView(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 12,
                              vertical: 12,
                            ),
                            child: authCard,
                          ),
                        ),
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
