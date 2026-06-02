using UnityEngine;
using UnityEngine.SceneManagement;

public class MenuController : MonoBehaviour
{
    public void OnMenuClick()
    {
        SceneManager.LoadScene("MainMenu");
    }

    public void OnLabClick()
    {
        SceneManager.LoadScene("Lab");
    }

    public void OnBattleClick()
    {
        SceneManager.LoadScene("Battle");
    }
}
