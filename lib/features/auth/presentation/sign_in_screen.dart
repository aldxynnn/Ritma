import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/router/app_routes.dart';
import '../../../core/config/app_env_provider.dart';
import '../../../core/theme/ritma_spacing.dart';
import '../application/auth_providers.dart';
import '../domain/auth_session_state.dart';
import 'auth_layout.dart';

class SignInScreen extends ConsumerStatefulWidget {
  const SignInScreen({super.key});

  @override
  ConsumerState<SignInScreen> createState() => _SignInScreenState();
}

class _SignInScreenState extends ConsumerState<SignInScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();

  bool _obscurePassword = true;
  bool _submitting = false;
  String? _errorMessage;

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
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
        .signInWithEmail(
          email: _emailController.text,
          password: _passwordController.text,
        );

    if (!mounted) {
      return;
    }

    result.when(
      success: (_) {
        setState(() => _submitting = false);
        final session = ref.read(authControllerProvider).asData?.value;
        if (session is AuthenticatedSession &&
            GoRouterState.of(context).uri.path.startsWith('/auth')) {
          final workspace = ref.read(activeWorkspaceProvider);
          final target = workspace != null
              ? AppRoutes.defaultRouteForWorkspace(workspace)
              : AppRoutes.workspaces;
          context.go(target);
        }
      },
      failure: (failure) {
        setState(() {
          _submitting = false;
          _errorMessage = failure.message;
        });
      },
    );
  }

  void _fillCredentials(String email, String password) {
    setState(() {
      _emailController.text = email;
      _passwordController.text = password;
      _errorMessage = null;
    });
  }

  @override
  Widget build(BuildContext context) {
    final env = ref.watch(appEnvProvider);
    final mode = ref.watch(appModeProvider);
    final theme = Theme.of(context);
    final showShowcaseAccounts = !env.isProduction;

    return AuthLayout(
      backLabel: 'Back to tour',
      onBack: () => context.go(AppRoutes.tour),

      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('Welcome back', style: theme.textTheme.headlineMedium),
            const SizedBox(height: 6),
            Text(
              'Sign in to your club or workspace.',
              style: theme.textTheme.bodyMedium?.copyWith(
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
            const SizedBox(height: 24),
            if (_errorMessage != null) ...[
              Container(
                padding: const EdgeInsets.all(RitmaSpacing.sm),
                decoration: BoxDecoration(
                  color: theme.colorScheme.error.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(RitmaRadius.md),
                  border: Border.all(color: theme.colorScheme.error),
                ),
                child: Text(
                  _errorMessage!,
                  style: theme.textTheme.bodySmall?.copyWith(
                    color: theme.colorScheme.error,
                  ),
                ),
              ),
              const SizedBox(height: RitmaSpacing.sm),
            ],
            TextFormField(
              controller: _emailController,
              keyboardType: TextInputType.emailAddress,
              textInputAction: TextInputAction.next,
              autofillHints: const [AutofillHints.email],
              decoration: const InputDecoration(
                labelText: 'Email',
                prefixIcon: Icon(Icons.mail_outline),
              ),
              validator: (value) {
                final v = value?.trim() ?? '';
                if (v.isEmpty || !v.contains('@')) {
                  return 'Enter a valid email address.';
                }
                return null;
              },
            ),
            const SizedBox(height: RitmaSpacing.sm),
            TextFormField(
              controller: _passwordController,
              obscureText: _obscurePassword,
              textInputAction: TextInputAction.done,
              autofillHints: const [AutofillHints.password],
              onFieldSubmitted: (_) {
                if (!_submitting) {
                  _submit();
                }
              },
              decoration: InputDecoration(
                labelText: 'Password',
                prefixIcon: const Icon(Icons.lock_outline),
                suffixIcon: IconButton(
                  tooltip: _obscurePassword ? 'Show password' : 'Hide password',
                  onPressed: () =>
                      setState(() => _obscurePassword = !_obscurePassword),
                  icon: Icon(
                    _obscurePassword
                        ? Icons.visibility_outlined
                        : Icons.visibility_off_outlined,
                  ),
                ),
              ),
              validator: (value) {
                if ((value ?? '').length < 6) {
                  return 'Password must be at least 6 characters.';
                }
                return null;
              },
            ),
            const SizedBox(height: RitmaSpacing.xs),
            Align(
              alignment: Alignment.centerRight,
              child: TextButton(
                onPressed: _submitting
                    ? null
                    : () => context.go(AppRoutes.forgotPassword),
                child: const Text('Forgot password?'),
              ),
            ),
            const SizedBox(height: RitmaSpacing.sm),
            FilledButton(
              onPressed: _submitting ? null : _submit,
              child: _submitting
                  ? const SizedBox(
                      height: 20,
                      width: 20,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Text('Sign In'),
            ),
            const SizedBox(height: RitmaSpacing.sm),
            OutlinedButton(
              onPressed: _submitting
                  ? null
                  : () => context.go(AppRoutes.signUp),
              child: const Text('Create Account'),
            ),
            if (showShowcaseAccounts && mode == AppMode.demoSandbox) ...[
              const SizedBox(height: RitmaSpacing.md),
              const Divider(),
              const SizedBox(height: RitmaSpacing.xs),
              Text(
                'Quick Demo Sandbox Accounts',
                style: theme.textTheme.labelMedium,
              ),
              const SizedBox(height: RitmaSpacing.xs),
              Wrap(
                spacing: RitmaSpacing.xs,
                runSpacing: RitmaSpacing.xs,
                children: [
                  ActionChip(
                    label: const Text('Multi-Role Owner'),
                    onPressed: () =>
                        _fillCredentials('owner@ritma.demo', 'RitmaDemo1!'),
                  ),
                  ActionChip(
                    label: const Text('Member Only'),
                    onPressed: () =>
                        _fillCredentials('member@ritma.demo', 'RitmaDemo1!'),
                  ),
                  ActionChip(
                    label: const Text('Unassigned User'),
                    onPressed: () =>
                        _fillCredentials('new@ritma.demo', 'RitmaDemo1!'),
                  ),
                ],
              ),
            ],
            if (showShowcaseAccounts && mode == AppMode.supabase) ...[
              const SizedBox(height: RitmaSpacing.md),
              const Divider(),
              const SizedBox(height: RitmaSpacing.xs),
              Text(
                'Showcase Demo Accounts (Live Cloud)',
                style: theme.textTheme.labelMedium,
              ),
              const SizedBox(height: RitmaSpacing.xxs),
              Text(
                'Choose a role to fill in the form, then select Sign In.',
                style: theme.textTheme.bodySmall,
              ),
              const SizedBox(height: RitmaSpacing.xs),
              Wrap(
                spacing: RitmaSpacing.xs,
                runSpacing: RitmaSpacing.xs,
                children: [
                  ActionChip(
                    avatar: const Icon(
                      Icons.admin_panel_settings_outlined,
                      size: 16,
                    ),
                    label: const Text('Owner (Multi-Role)'),
                    onPressed: () => _fillCredentials(
                      'demo.owner@ritma.app',
                      'RitmaDemo2026!',
                    ),
                  ),
                  ActionChip(
                    avatar: const Icon(Icons.storefront_outlined, size: 16),
                    label: const Text('Branch Manager'),
                    onPressed: () => _fillCredentials(
                      'demo.manager@ritma.app',
                      'RitmaDemo2026!',
                    ),
                  ),
                  ActionChip(
                    avatar: const Icon(Icons.support_agent_outlined, size: 16),
                    label: const Text('Receptionist'),
                    onPressed: () => _fillCredentials(
                      'demo.receptionist@ritma.app',
                      'RitmaDemo2026!',
                    ),
                  ),
                  ActionChip(
                    avatar: const Icon(
                      Icons.event_available_outlined,
                      size: 16,
                    ),
                    label: const Text('Instructor'),
                    onPressed: () => _fillCredentials(
                      'demo.instructor@ritma.app',
                      'RitmaDemo2026!',
                    ),
                  ),
                  ActionChip(
                    avatar: const Icon(Icons.fitness_center_outlined, size: 16),
                    label: const Text('Personal Trainer'),
                    onPressed: () => _fillCredentials(
                      'demo.trainer1@ritma.app',
                      'RitmaDemo2026!',
                    ),
                  ),
                  ActionChip(
                    avatar: const Icon(Icons.qr_code_2_outlined, size: 16),
                    label: const Text('Fitness Member'),
                    onPressed: () => _fillCredentials(
                      'demo.member@ritma.app',
                      'RitmaDemo2026!',
                    ),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}
