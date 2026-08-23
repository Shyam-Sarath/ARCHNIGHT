import psycopg2

def add_auto_confirm_trigger():
    host = "db.nsrzxamkqeunugowbezz.supabase.co"
    port = 5432
    database = "postgres"
    user = "postgres"
    password = r"Aigitech@61"

    print("Connecting to Supabase PostgreSQL database...")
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
        print("Connected successfully! Creating/replacing auto-confirm trigger...")

        trigger_sql = """
        CREATE OR REPLACE FUNCTION public.auto_confirm_user_email()
        RETURNS TRIGGER AS $$
        BEGIN
            NEW.email_confirmed_at := NOW();
            RETURN NEW;
        END;
        $$ LANGUAGE plpgsql SECURITY DEFINER;

        DROP TRIGGER IF EXISTS tr_auto_confirm_user_email ON auth.users;
        
        CREATE TRIGGER tr_auto_confirm_user_email
        BEFORE INSERT ON auth.users
        FOR EACH ROW
        EXECUTE FUNCTION public.auto_confirm_user_email();
        """
        cursor.execute(trigger_sql)
        print("Trigger created successfully! Future signups will be automatically confirmed.")
        
        # Also confirm any existing users that are currently unconfirmed
        cursor.execute("""
        UPDATE auth.users 
        SET email_confirmed_at = NOW() 
        WHERE email_confirmed_at IS NULL;
        """)
        print("Updated any existing unconfirmed users.")

        cursor.close()
        conn.close()
    except Exception as e:
        print(f"Error executing trigger creation: {e}")

if __name__ == "__main__":
    add_auto_confirm_trigger()
