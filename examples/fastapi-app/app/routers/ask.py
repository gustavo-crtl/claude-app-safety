import os

from fastapi import APIRouter, Depends
from openai import OpenAI
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Note, User
from ..schemas import QuestionIn
from ..security import get_current_user

router = APIRouter(prefix="/ask", tags=["ask"])
client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])


# "Ask your notes": finds the closest notes and lets the model answer.
@router.post("/")
def ask(payload: QuestionIn, _user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    vector = client.embeddings.create(model="text-embedding-3-small", input=payload.question).data[0].embedding
    notes = db.scalars(select(Note).order_by(Note.embedding.cosine_distance(vector)).limit(5)).all()
    context = "\n\n".join(note.body for note in notes)
    completion = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {"role": "system", "content": f"Answer using these notes:\n{context}"},
            {"role": "user", "content": payload.question},
        ],
    )
    return {"answer": completion.choices[0].message.content}
