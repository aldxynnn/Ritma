import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/router/app_routes.dart';
import '../../../core/theme/ritma_spacing.dart';
import '../application/auth_providers.dart';
import 'auth_layout.dart';

class ForgotPasswordScreen extends ConsumerStatefulWidget {
  const ForgotPasswordScreen({super.key});

  @override
  ConsumerState<ForgotPasswordScreen> createState() =>
      _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends ConsumerState<ForgotPasswordScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  bool _submitting = false;
  bool _sent = false;
  String? _errorMessage;

  @override
  void dispose() {
    _emailController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!(_formKey.currentState?.validate() ?? false)) {
      return;
    }
    setState(() {
      _submitting = true;
      _errorMessage = null;
    });

    final result = await ref
        .read(authControllerProvider.notifier)
        .sendPasswordResetEmail(email: _emailController.text);

    if (!mounted) {
      return;
    }

    result.when(
      success: (_) {
        setState(() {
          _submitting = false;
          _sent = true;
        });
      },
      failure: (failure) {
        setState(() {
          _submitting = false;
          _errorMessage = failure.message;
        });
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return AuthLayout(
      title: 'Password Recovery',
      subtitle: _sent ? '' : 'Enter your email to get a password reset link.',
      headline: 'RESET.',
      accent: 'REFOCUS.',
      backLabel: 'Back to Sign In',
      onBack: () {
        if (context.canPop()) {
          context.pop();
        } else {
          context.go(AppRoutes.signIn);
        }
      },
      photo: ClubImages.reformer,
      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (_sent) ...[
              const Align(
                alignment: Alignment.centerLeft,
                child: Icon(Icons.mark_email_read_outlined, size: 36),
              ),
              const SizedBox(height: 16),
              Text(
                'If an account exists for ${_emailController.text.trim()}, we sent a password reset link.',
                style: theme.textTheme.bodyMedium,
              ),
              const SizedBox(height: 20),
              OutlinedButton(
                onPressed: () => context.go(AppRoutes.signIn),
                child: const Text('Back to Sign In'),
              ),
            ] else ...[
              if (_errorMessage != null) ...[
                Text(
                  _errorMessage!,
                  style: theme.textTheme.bodySmall?.copyWith(
                    color: theme.colorScheme.error,
                  ),
                ),
                const SizedBox(height: RitmaSpacing.sm),
              ],
              TextFormField(
                controller: _emailController,
                keyboardType: TextInputType.emailAddress,
                autofillHints: const [AutofillHints.email],
                textInputAction: TextInputAction.done,
                onFieldSubmitted: (_) {
                  if (!_submitting) _submit();
                },
                decoration: const InputDecoration(
                  labelText: 'Email',
                  prefixIcon: Icon(Icons.mail_outline),
                ),
                validator: (v) {
                  final val = v?.trim() ?? '';
                  return val.isEmpty || !val.contains('@')
                      ? 'Enter a valid email.'
                      : null;
                },
              ),
              const SizedBox(height: RitmaSpacing.md),
              AuthAction(
                label: 'Send Recovery Link',
                busy: _submitting,
                onSubmit: _submit,
              ),
            ],
          ],
        ),
      ),
    );
  }
}
