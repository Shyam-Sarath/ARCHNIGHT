import psycopg2
import bcrypt
import uuid
import json

def create_admin():
    host = "db.nsrzxamkqeunugowbezz.supabase.co"
    port = 5432
    database = "postgres"
    user = "postgres"
    password = r"Aigitech@61"
    
    admin_name = "Rio"
    admin_email = "krishifarmer1@gmail.com"
    admin_phone = "+91 88888 77777"
    plain_password = "admin@57"

    print(f"Generating bcrypt hash for '{plain_password}'...")
    salt = bcrypt.gensalt(rounds=10)
    hashed = bcrypt.hashpw(plain_password.encode('utf-8'), salt).decode('utf-8')
    if hashed.startswith("$2b$"):
        hashed = "$2a$" + hashed[4:]
    
    user_id = str(uuid.uuid4())
    identity_id = str(uuid.uuid4())

    try:
        conn = psycopg2.connect(
            host=host,
            port=port,
            database=database,
            user=user,
            password=password
        )
        conn.autocommit = True
        cursor = conn.cursor()
        
        # 1. Insert into public.users
        print("Inserting user into public.users...")
        cursor.execute(
            "INSERT INTO public.users (id, name, phone, email, role) VALUES (%s, %s, %s, %s, 'admin');",
            (user_id, admin_name, admin_phone, admin_email)
        )

        # 2. Insert into auth.users
        print("Inserting user into auth.users...")
        raw_app_meta = json.dumps({"provider": "email", "providers": ["email"]})
        raw_user_meta = json.dumps({
            "id": user_id,
            "name": admin_name,
            "phone": admin_phone,
            "role": "admin",
            "is_mock": False
        })
        
        cursor.execute("""
            INSERT INTO auth.users (
                instance_id,
                id,
                aud,
                role,
                email,
                encrypted_password,
                email_confirmed_at,
                last_sign_in_at,
                raw_app_meta_data,
                raw_user_meta_data,
                created_at,
                updated_at,
                confirmation_token,
                email_change,
                email_change_token_new,
                recovery_token,
                phone,
                phone_confirmed_at
            ) VALUES (
                '00000000-0000-0000-0000-000000000000',
                %s,
                'authenticated',
                'authenticated',
                %s,
                %s,
                NOW(),
                NULL,
                %s,
                %s,
                NOW(),
                NOW(),
                '',
                '',
                '',
                '',
                %s,
                NOW()
            );
        """, (user_id, admin_email, hashed, raw_app_meta, raw_user_meta, admin_phone))

        # 3. Insert into auth.identities
        print("Inserting user into auth.identities...")
        identity_data = json.dumps({
            "sub": user_id,
            "email": admin_email,
            "email_verified": True,
            "phone_verified": True
        })
        
        cursor.execute("""
            INSERT INTO auth.identities (
                id,
                user_id,
                provider_id,
                provider,
                identity_data,
                created_at,
                updated_at
            ) VALUES (
                %s,
                %s,
                %s,
                'email',
                %s,
                NOW(),
                NOW()
            );
        """, (identity_id, user_id, admin_email, identity_data))

        print(f"\nSuccessfully created Admin '{admin_name}'!")
        print(f"Login details:\nUsername/Gmail: {admin_email}\nPassword: {plain_password}")
        
        cursor.close()
        conn.close()
    except Exception as e:
        print("Error creating admin user:", e)

if __name__ == "__main__":
    create_admin()
