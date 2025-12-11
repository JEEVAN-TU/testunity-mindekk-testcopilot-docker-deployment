import { openApiRequest } from '@/utils/api-resolver/api';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');

  if (!code) {
    return NextResponse.json(
      { error: 'No authorization code provided' },
      { status: 400 }
    );
  }

  try {
    const response = await openApiRequest<{
      message: string;
      user: {
        name: string;
        isOnboardingTourCompleted: boolean;
        isOnboarded: boolean;
        email: string;
        avatar: string;
        _id: string;
        createdAt: string;
        updatedAt: string;
        currentProjectId: string;
        __v: number;
      };
      accessToken: string;
      refreshToken: string;
      token: string;
    }>({
      method: 'post',
      url: '/api/v1/user/githubCallback',
      headers: { 'Content-Type': 'application/json' },
      data: { code },
    });

    if (response?.data.accessToken) {
      // Use the request origin to automatically detect the correct URL
      const requestUrl = new URL(req.url);
      const baseUrl =
        process.env.NEXT_PUBLIC_APP_URL ||
        `${requestUrl.protocol}//${requestUrl.host}`;
      console.log('baseUrl,baseUrl', baseUrl);

      // Check if user needs onboarding
      const redirectUrl = !response.data.user.isOnboardingTourCompleted
        ? `${baseUrl}/onboarding`
        : `${baseUrl}/dashboard`;

      const res = NextResponse.redirect(redirectUrl);

      res.cookies.set('token', response?.data.accessToken, {
        path: '/',
        maxAge: 7 * 24 * 60 * 60,
      });
      res.cookies.set('user', JSON.stringify(response?.data.user), {
        path: '/',
        maxAge: 7 * 24 * 60 * 60,
      });
      res.cookies.set(
        'project-id',
        response?.data?.user?.currentProjectId, // no JSON.stringify
        {
          path: '/',
          maxAge: 7 * 24 * 60 * 60, // 7 days
        }
      );

      return res;
    }
    console.log('the route has been caaled at the callback url');

    return NextResponse.json(
      { error: 'Token or user data missing in response' },
      { status: 500 }
    );
  } catch (error) {
    console.error('Error during GitHub callback', error);
    return NextResponse.json(
      { error: 'Authentication failed' },
      { status: 500 }
    );
  }
}
