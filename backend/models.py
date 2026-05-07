from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()


class FamilyMember(db.Model):
    __tablename__ = 'family_members'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), nullable=False)
    age = db.Column(db.Integer)
    relation = db.Column(db.String(20))  # 如：本人、父母、配偶、子女
    health_tags = db.Column(db.Text)  # JSON字符串，如 ["高血压","糖尿病","青霉素过敏"]
    avatar = db.Column(db.String(10), default='👤')  # emoji头像

    drugs = db.relationship('Drug', backref='owner', lazy=True)

    def to_dict(self):
        import json
        return {
            'id': self.id,
            'name': self.name,
            'age': self.age,
            'relation': self.relation,
            'health_tags': json.loads(self.health_tags) if self.health_tags else [],
            'avatar': self.avatar
        }


class Drug(db.Model):
    __tablename__ = 'drugs'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    category = db.Column(db.String(50))  # 感冒药、止痛药、降压药等
    specification = db.Column(db.String(100))  # 规格
    dosage = db.Column(db.String(200))  # 用法用量
    production_date = db.Column(db.String(20))  # 生产日期
    expiry_date = db.Column(db.String(20))  # 有效期至
    contraindications = db.Column(db.Text)  # 禁忌症，JSON数组
    side_effects = db.Column(db.Text)  # 副作用
    instructions = db.Column(db.Text)  # 说明书摘要
    quantity = db.Column(db.Integer, default=1)  # 数量
    image_url = db.Column(db.String(200))  # 药品图片路径
    owner_id = db.Column(db.Integer, db.ForeignKey('family_members.id'))
    created_at = db.Column(db.DateTime, default=datetime.now)

    def is_expiring_soon(self):
        if not self.expiry_date:
            return False
        try:
            expiry = datetime.strptime(self.expiry_date, '%Y-%m-%d')
            days_left = (expiry - datetime.now()).days
            return 0 < days_left <= 30
        except ValueError:
            return False

    def is_expired(self):
        if not self.expiry_date:
            return False
        try:
            expiry = datetime.strptime(self.expiry_date, '%Y-%m-%d')
            return datetime.now() > expiry
        except ValueError:
            return False

    def to_dict(self):
        import json
        return {
            'id': self.id,
            'name': self.name,
            'category': self.category,
            'specification': self.specification,
            'dosage': self.dosage,
            'production_date': self.production_date,
            'expiry_date': self.expiry_date,
            'contraindications': json.loads(self.contraindications) if self.contraindications else [],
            'side_effects': self.side_effects,
            'instructions': self.instructions,
            'quantity': self.quantity,
            'image_url': self.image_url,
            'owner_id': self.owner_id,
            'owner_name': self.owner.name if self.owner else None,
            'is_expiring_soon': self.is_expiring_soon(),
            'is_expired': self.is_expired(),
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M') if self.created_at else None
        }
