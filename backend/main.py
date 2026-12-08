from fastapi import FastAPI

from controllers.patients import router as patients_router
from databases.NEO4JCONNECT import NEO4J_EXCEPTION_HANDLERS, neo4j_lifespan


app = FastAPI(
    lifespan=neo4j_lifespan,
    exception_handlers=NEO4J_EXCEPTION_HANDLERS,
)
app.include_router(patients_router)


@app.get("/")
def read_root():
    return {"Hello": "World"}


@app.get("/items/{item_id}")
def read_item(item_id: int, q: str | None = None):
    return {"item_id": item_id, "q": q}
