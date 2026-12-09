from fastapi import FastAPI

from controllers.patients import router as patients_router
from controllers.reports import REPORT_EXCEPTION_HANDLERS, router as reports_router
from databases.NEO4JCONNECT import register_neo4j_exception_handlers
from databases.REDISCONNECT import REDIS_EXCEPTION_HANDLERS
from databases.lifespan import lifespan


app = FastAPI(
    lifespan=lifespan,
    exception_handlers=REDIS_EXCEPTION_HANDLERS | REPORT_EXCEPTION_HANDLERS,
)
register_neo4j_exception_handlers(app)
app.include_router(patients_router)
app.include_router(reports_router)


@app.get("/")
def read_root():
    return {"Hello": "World"}


@app.get("/items/{item_id}")
def read_item(item_id: int, q: str | None = None):
    return {"item_id": item_id, "q": q}
