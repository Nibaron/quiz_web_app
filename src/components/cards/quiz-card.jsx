import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { adminQuizResultsPath, quizPath, resultPath } from "../../utils/routes";
import useTranslation from "../../hooks/useTranslation";
import defaultCardBg from "../../assets/backgrounds/1.jpeg";
import { ArrowRightIcon, CheckIcon, HeartFilledIcon, HeartIcon } from '../../assets/icons';

// Reliable web fallback image with local asset backup for offline use
// Set inline (not via a Tailwind class) so the box keeps its 16:9 size whatever the Tailwind setup
const THUMBNAIL_RATIO = { aspectRatio: '16 / 9' };

const WEB_FALLBACK_IMAGE =
    "https://images.unsplash.com/photo-1504805572947-34fad45aed93?auto=format&fit=crop&w=1200&q=80";



export default function QuizCard({
    id,
    slug,
    title,
    details,
    backgroundImg,
    is_attempted,
    totalQuestions,
    totalAttempts,
    isGuest,
    isAdmin,
    categorySlug,
    isFavorite = false,
    onToggleFavorite,
}) {
    const { t } = useTranslation();
    const [imgSrc, setImgSrc] = useState(backgroundImg || WEB_FALLBACK_IMAGE);

    useEffect(() => {
        setImgSrc(backgroundImg || WEB_FALLBACK_IMAGE);
    }, [backgroundImg]);

    const handleImageError = () => {
        if (imgSrc !== WEB_FALLBACK_IMAGE) {
            setImgSrc(WEB_FALLBACK_IMAGE);
        } else if (imgSrc !== defaultCardBg) {
            setImgSrc(defaultCardBg);
        }
    };

    // Prefer the readable slug in the URL; the id still works for older quizzes
    const quizKey = slug || id;
    let linkDestination = quizPath(categorySlug, quizKey);
    let ctaLabel = t('quizCard.start');
    if (isAdmin) {
        // Admins do not take quizzes; the card opens the quiz's results instead
        linkDestination = adminQuizResultsPath(slug || id);
        ctaLabel = t('quizCard.viewResults');
    } else if (isGuest) {
        // The private route sends guests to login and brings them back to this quiz
        ctaLabel = t('quizCard.loginToStart');
    } else if (is_attempted) {
        linkDestination = resultPath(categorySlug, quizKey);
        ctaLabel = t('quizCard.viewResult');
    }

    // Heart button: a sibling of the link (not inside it) so pressing it never opens the quiz
    const handleFavoriteClick = (event) => {
        event.preventDefault();
        event.stopPropagation();
        onToggleFavorite?.();
    };

    return (
        <div className="relative h-full">
            <Link
                to={linkDestination}
                className="group card flex h-full flex-col overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-card-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
            >
                {/* Thumbnail: fixed 16:9 box. The image is absolutely positioned so its own
                    size can never stretch the box; object-cover crops it to fit. */}
                <div className="relative w-full shrink-0 overflow-hidden bg-primary-100" style={THUMBNAIL_RATIO}>
                    <img
                        src={imgSrc}
                        alt={title || t('quizCard.thumbnailAlt')}
                        onError={handleImageError}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/0 to-black/0" />

                    {is_attempted && (
                        <span className="badge absolute left-3 top-3 bg-success text-white shadow">
                            <CheckIcon /> {t('quizCard.completed')}
                        </span>
                    )}

                    {totalQuestions > 0 && (
                        <span className="badge absolute bottom-3 left-3 bg-white/90 text-primary">
                            {t('quizCard.questions', { count: totalQuestions })}
                        </span>
                    )}
                </div>

                {/* Body */}
                <div className="flex flex-1 flex-col p-4">
                    <h3 className="font-display text-xl leading-snug text-primary line-clamp-1" title={title}>
                        {title}
                    </h3>
                    <p className="mt-1 mb-4 text-sm text-muted line-clamp-2 min-h-[2.5rem]">
                        {details}
                    </p>

                    <div className="mt-auto flex items-center justify-between border-t border-gray-100 pt-3">
                        <span className="text-xs text-muted">
                            {totalAttempts > 0
                                ? t('quizCard.participants', { count: totalAttempts })
                                : t('quizCard.beFirst')}
                        </span>
                        <span
                            className={`inline-flex items-center gap-1 text-sm font-semibold ${is_attempted ? 'text-success' : 'text-secondary'}`}
                        >
                            {ctaLabel} <ArrowRightIcon className="transition-transform group-hover:translate-x-1" />
                        </span>
                    </div>
                </div>
            </Link>

            {onToggleFavorite && (
                <button
                    type="button"
                    onClick={handleFavoriteClick}
                    aria-pressed={isFavorite}
                    aria-label={isFavorite ? t('quizCard.unsave') : t('quizCard.save')}
                    title={isFavorite ? t('quizCard.unsave') : t('quizCard.save')}
                    className={`absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-lg shadow transition-transform hover:scale-110 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${isFavorite ? 'text-rose-500' : 'text-primary/60 hover:text-rose-500'}`}
                >
                    {isFavorite ? <HeartFilledIcon /> : <HeartIcon />}
                </button>
            )}
        </div>
    )
}
