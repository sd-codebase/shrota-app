from routes.languages import router as languages_router
from routes.genres import router as genres_router
from routes.authors import router as authors_router
from routes.artists import router as artists_router
from routes.publications import router as publications_router
from routes.books import router as books_router
from routes.files import router as files_router
from routes.auth import router as auth_router
from routes.user_auth import router as user_auth_router
from routes.users import router as users_router
from routes.search import router as search_router
from routes.user_activity import router as user_activity_router
from routes.content_promotion import router as content_promotion_router
from routes.user_preferences import router as user_preferences_router
from routes.mobile import router as mobile_router
from routes.admin_users import router as admin_users_router
from routes.notifications import router as notifications_router
from routes.events import router as events_router
from routes.news import router as news_router
from routes.admin_team import router as admin_team_router
from routes.app_open_ad import router as app_open_ad_router
from routes.activity import router as activity_router
from routes.insights import router as insights_router
from routes.royalty import router as royalty_router
from routes.payments import router as payments_router
from routes.billing import router as billing_router
from routes.home import router as home_router
from routes.inbox import router as inbox_router
from routes.reviews import router as reviews_router
from routes.app_menu import app_router as app_menu_router, admin_router as menu_admin_router
from routes.review_moderation import router as review_moderation_router
from routes.support import user_router as support_user_router, admin_router as support_admin_router
from routes.feature_flags import router as feature_flags_router, app_router as app_feature_flags_router
