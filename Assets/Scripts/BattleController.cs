using UnityEngine;
using UnityEngine.SceneManagement;

public class BattleController : MonoBehaviour
{
    public void OnBackClick()
    {
        SceneManager.LoadScene("Map");
    }
}
