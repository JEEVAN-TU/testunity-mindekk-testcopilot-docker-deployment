'use client';

import { Card, CardContent } from '@/components/ui/card';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from '@/components/ui/carousel';
import Autoplay from 'embla-carousel-autoplay';
import Image from 'next/image';
import * as React from 'react';

// Define content for carousel slides
const carouselContent = [
  {
    title: '🚀 Join 9,700+ QA Engineers',
    description:
      'Over 125,000+ AI-generated test cases created and counting — streamline your testing process and elevate quality with intelligent automation.',
    image: '/images/ai-test-case.svg',
  },
  {
    title: 'Figma to Test Case Generator',
    description:
      'Convert design flows into actionable test cases directly from your Figma files.',
    image: '/images/figma-to-ai.svg',
  },
  {
    title: 'Jira to Test Case Generator',
    description:
      'Auto-generate test cases from Jira stories, tasks, and acceptance criteria.',
    image: '/images/jire-.svg',
  },
  {
    title: 'Test Suites with Case Collections',
    description:
      'Group related test cases into suites for structured and efficient testing.',
    image: '/images/test-suite.svg',
  },
  {
    title: 'Smart Test Plan & Test Run Management',
    description:
      'Create test plans, organize test runs, and track execution all in one place.',
    image: '/images/test-plan.svg',
  },
];

// Fixed background image path
const backgroundImage = '/images/backrground.svg';

export function CarouselBanners() {
  const [api, setApi] = React.useState<CarouselApi>();
  const [current, setCurrent] = React.useState(0);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [count, setCount] = React.useState(0);

  const autoplayPlugin = React.useRef(Autoplay({ delay: 1200 }));

  React.useEffect(() => {
    if (!api) return;
    setCount(api.scrollSnapList().length);
    setCurrent(api.selectedScrollSnap() + 1);
    api.on('select', () => setCurrent(api.selectedScrollSnap() + 1));
  }, [api]);

  return (
    <div
      className="bg-muted relative m-0 hidden w-full p-0 md:block h-screen overflow-hidden"
      style={{
        backgroundImage: `url(${backgroundImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
    >
      {/* Fixed background image - visually hidden but used for SEO */}
      <div className="sr-only">
        <Image
          src={backgroundImage}
          alt="Background"
          width={1920}
          height={1080}
          priority
          unoptimized
        />
      </div>

      {/* Container to center the carousel horizontally and position it higher vertically */}
      <div className="flex items-start justify-center h-full w-full pt-32">
        {/* Carousel on top of the background */}
        <Carousel
          setApi={setApi}
          plugins={[autoplayPlugin.current]}
          className="m-0 w-full max-w-2xl p-0 relative z-10"
          onMouseEnter={autoplayPlugin.current.stop}
          onMouseLeave={autoplayPlugin.current.reset}
        >
          <CarouselContent className="m-0 w-full p-0">
            {carouselContent.map((content, index) => (
              <CarouselItem
                key={index}
                className="m-0 w-full flex-shrink-0 p-0"
              >
                <Card className="m-0 w-full border-0 bg-transparent p-0 shadow-none">
                  <CardContent className="relative m-0 flex w-full items-center justify-center p-0 pt-4">
                    <div className="flex flex-col items-center">
                      <Image
                        src={content.image}
                        alt={content.title}
                        width={600}
                        height={375}
                        className="max-w-full h-auto mb-0" /* Removed margin-bottom completely */
                        priority
                        unoptimized
                      />
                      <div className="bg-transparent px-4 pb-4 text-center -mt-4">
                        {/* Single Image for Avatar Stack */}
                        {index == 0 && (
                          <Image
                            src="/images/avatar-image.svg"
                            alt="QA Avatars"
                            width={140}
                            height={40}
                            className="mx-auto mb-1 w-40 h-auto"
                            unoptimized
                          />
                        )}
                        {/* Heading */}
                        <h2 className="text-xl font-semibold text-white mb-2">
                          {content.title}
                        </h2>
                        {/* Description */}
                        <p className="text-sm text-white max-w-md mx-auto">
                          {/* Over <span className="font-bold">125,000+</span>{' '}
                          AI-generated test cases created and counting —
                          streamline your testing process and elevate quality
                          with intelligent automation. */}
                          {content.description}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </CarouselItem>
            ))}
          </CarouselContent>

          {/* Carousel indicators */}
          <div className="absolute -bottom-8 left-1/2 flex -translate-x-1/2 transform space-x-2 p-2 z-20">
            {carouselContent.map((_, dotIndex) => (
              <div
                key={dotIndex}
                className={`h-2 w-2 rounded-full transition-all duration-300 cursor-pointer ${
                  current === dotIndex + 1
                    ? 'w-4 bg-white'
                    : 'bg-white bg-opacity-60'
                }`}
                onClick={() => api?.scrollTo(dotIndex)}
              />
            ))}
          </div>
        </Carousel>
      </div>
    </div>
  );
}
